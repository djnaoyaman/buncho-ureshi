import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fixture,cases,stages,colors} from './fixtures/boat-choice.mjs';
import {openBoatChoice,currentBoatChoice,advanceBoatChoice,refreshOwnBoatPoll} from '../src/home-boat-choice.js';
const source=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
const before=readFileSync(process.env.BOAT_BASE_GAME,'utf8');
const section=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i);return s.slice(i,j)};
const renderer=s=>new Function('boatRest','roomKey','birdSvg','boatHull','escape','fieldPending','economyPending',
  section(s,'const boatPosition=turn=>','  function useBoat(button)')+'\nreturn boatPlay;');
const build=(s,rest,pending)=>renderer(s)(()=>rest,id=>id==='paper-aqua-cozy'?'ripple':id==='paper-sky-cozy'?'mirror':'other',
  (c,stage,pose)=>'<span data-test-pose="'+pose+'"></span>','<path/>',x=>x,pending,pending);
test('legacy native HTML unchanged for shop, room book, home ready/rest and all papers',()=>{
 let total=0;
 for(const profile of Object.keys(cases))for(const stage of stages)for(const color of colors)
 for(const paper of ['paper-mint-cozy','paper-sky-cozy','paper-aqua-cozy'])
 for(const rest of [true,false])for(const pending of [true,false]){
   const old=build(before,rest,pending),next=build(source,rest,pending),{b}=fixture(profile,stage,color);
   for(const turn of ['start','send','return','peek'])for(const home of [true,false]){
    // The only intended native markup delta is keeping close actionable during pending.
    const expected=old(b,turn,home,paper).replace(/(data-boat-action="close"[^>]+)disabled>/,'$1>');
    assert.equal(next(b,turn,home,paper),expected);
    total++;
   }
 }
 assert.equal(total,Object.keys(cases).length*stages.length*colors.length*3*4*8);console.log('native complete HTML frames',total);
});
test('real renderer uses midpoint, preference-specific pose, visible answer and child return',()=>{
 let total=0;
 const draw=build(source,false,false);
 for(const profile of Object.keys(cases))for(const stage of stages)for(const color of colors)
 for(const p of ['mint','sky','aqua']){
  const {w,b,c}=fixture(profile,stage,color),paper='paper-'+p+'-cozy';
  w.decor.equipped.paper=paper;w.decor.inventory[1]={id:paper,slot:'paper',color:p,tier:'cozy'};
  let t=openBoatChoice(w,b,c);
  for(const action of ['mid','wait','wait','return-child']){
   t=advanceBoatChoice(w,b,c,t,t.token,action);assert(t);
   const h=draw(b,t.state,true,paper,t),sc=t.scene;
   assert(h.includes('data-boat-turn="'+t.state+'"'));
   assert(h.includes('data-boat-shore="'+sc.shore+'" transform="translate('+sc.boatX+' 92)'));
   assert(h.includes('data-room-pose="'+sc.pose+'"'));
   assert(h.includes('data-boat-target="'+sc.target+'"'));
   assert(h.includes('width:24%;left:'+(sc.birdX-12)+'%;bottom:'+sc.birdBottom+'%'));
   assert(h.includes('data-boat-surface="'+sc.surface+'"'));assert(h.includes(sc.line));
   assert(h.includes('data-boat-action="close"'));
   for(const o of t.options)assert(h.includes('data-boat-action="'+o.id+'"'));
   if(sc.mark==='song')assert(h.includes('translate(173 27)'));
   assert.equal(h.includes('data-boat-action="mid"'),t.options.some(o=>o.id==='mid'));
   total++;
  }
 }
 console.log('new rendered frame checks',total);
});
// Execute the actual bound controller, with synthetic dom, exact pure model and deferred snapshot.
const controller=section(source,'  function boatView(b){','  // Two garden views');
const instantiate=new Function('d',`
 const {world:initial,openBoatChoice,advanceBoatChoice}=d;let world=initial,selected=world.birds[0].id,alive=true,pagePresent=true,
 sheetOpen=true,panel='garden',fieldPending=false,economyPending=false,busy=0,pollFlight=null,awayReturnRequest=null,error='',
 careRub=false,homeGoodbyePending=false,endingPlayer=null,fieldViewRequest=0,careGeneration=0,homeBoat=null,boatSerial=0,
 homeFurnitureTurn=null,homeSwing=null,homeLadder=null,homeBath=null,homeRain=null,homeDew=null;
 const boatButtons=new WeakMap(),document={hidden:false,body:{dataset:{}}};
 const chosen=()=>world.birds.find(x=>x.id===selected),canBoatAtHome=b=>b&&b.id===selected&&sheetOpen&&panel==='garden',
 photoKey=b=>[world.worldId,b.id,b.bornTick],currentSet=w=>Object.values(w.decor.equipped),
 boatPosition=t=>t==='mid'||t==='mid-watch'?128:t==='send'?176:t==='peek'?87:67;
 let buttons=[],pendingRead=null,storeOverride=null,polls=0,lastFocus=null;
 const root={isConnected:true,contains:b=>buttons.includes(b),querySelector:q=>buttons.find(b=>q.includes('="'+b.dataset.boatAction+'"'))||null,querySelectorAll:()=>[]};
 function render(){
   const keys=homeBoat?(homeBoat.choice?homeBoat.choice.options.map(x=>x.id):['push','wait','close']):['open'];
   buttons=keys.map(key=>({dataset:{boatAction:key},disabled:false,getClientRects:()=>[{}],
    closest:q=>q.includes('data-boat-play')?{dataset:{boatOwner:selected}}:{},focus(){lastFocus=key},scrollIntoView(){}}));
   bindBoat({querySelectorAll:()=>buttons});
 }
 const store={exportSnapshot:()=>{
   const value=JSON.stringify(storeOverride||world);
   if(pendingRead)return new Promise(ok=>pendingRead.resolve=()=>ok(value));
   return Promise.resolve(value);
 }};
 const settlePresentationPoll=async()=>true,poll=()=>{polls++};
 ${controller}
 render();
 return {choose:key=>visitBoat(buttons.find(x=>x.dataset.boatAction===key)),btn:key=>buttons.find(x=>x.dataset.boatAction===key),
  visit:visitBoat,state:()=>homeBoat,focus:()=>lastFocus,polls:()=>polls,delay:()=>{pendingRead={}},resolve:()=>{const q=pendingRead;pendingRead=null;q.resolve()},
  changeWorld:()=>{world={...world,revision:world.revision+1};render()},
  otherSave:()=>{storeOverride={...world,revision:world.revision+1}},
  pending:on=>{fieldPending=on;busy=on?1:0},render};
`);
const scenario=()=>{const {w}=fixture('explorer','adult','white');return instantiate({world:w,openBoatChoice,advanceBoatChoice})};
test('controller: midpoint, repeated observation, own return, stale DOM, pending close',async()=>{
 const q=scenario();await q.choose('open');assert(q.state().choice);assert.equal(q.focus(),'push');
 await q.choose('mid');assert.equal(q.state().turn,'mid');
 const stale=q.btn('wait');await q.choose('wait');const state=q.state();assert.equal(state.turn,'mid-watch');
 await q.visit(stale);assert.equal(q.state(),state);
 await q.choose('return-child');assert.equal(q.state().turn,'child-return');
 q.pending(true);await q.choose('close');assert.equal(q.state(),null);assert.equal(q.focus(),'open');
});
test('controller: deferred write observation cannot accept old control at new revision',async()=>{
 const q=scenario();await q.choose('open');q.delay();
 const pending=q.choose('mid');q.changeWorld();q.resolve();await pending;assert.equal(q.state().turn,'start');
});
test('controller: another tab changes even if old button stays attached',async()=>{
 const q=scenario();await q.choose('open');q.otherSave();await q.choose('mid');assert.equal(q.state(),null);assert.equal(q.polls(),1);
});
