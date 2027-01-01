import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createWorld,createBird,validateWorld,parseSave,serializeWorld} from './src/engine.js';
import {isAlive,lifeStatus} from './src/life-care.js';
import {profiles} from './tests/fixtures/ladder-choice.mjs';
import * as ladder from './src/home-ladder-choice.js';
const src=fs.readFileSync('./src/game.js','utf8');
const slice=src.slice(src.indexOf('  function homeLadderContext('),src.indexOf('  // A quiet observation'));
const make=new Function('world','bird','l','store','isAlive','lifeStatus',[
"const {openLadderChoice,currentLadderChoice,advanceLadderChoice,refreshOwnLadderPoll}=l;",
"let alive=true,document={body:{dataset:{}},hidden:false},sheetOpen=true,panel='garden',selected=bird.id,photoStages=['juvenile','adult'],careGeneration=0,fieldViewRequest=1;",
"let pagePresent=true,awayReturnRequest=null,error='',fieldPending=false,economyPending=false,busy=false,pollFlight=null;",
"let homeLadder=null,homeSwing,homeBath,homeFurnitureTurn,homeDew,homeRain,homeBoat,homeGoodbyePending=false,careRub=false,endingPlayer=null;",
"const growthHomeAvailable=()=>true,chosen=()=>world.birds.find(b=>b.id===selected),currentSet=w=>JSON.stringify(w.decor.equipped),photoKey=b=>JSON.stringify([world.worldId,b.id,b.bornTick]);",
"let views=0,polls=0;const root={isConnected:true,contains:b=>b.connected,querySelector:()=>null},poll=()=>polls++,render=()=>views++;",
slice,
"return {turn:()=>homeLadder?.turn,views:()=>views,polls:()=>polls,change:k=>{if(k==='bird')selected=world.birds.find(b=>b.id!==bird.id).id;if(k==='background')pagePresent=false;if(k==='hidden')document.hidden=true;if(k==='sheet')sheetOpen=false;if(k==='view')careGeneration++;},btn:key=>{const box={dataset:{homeLadder:homeLadderContext(bird).key,homeLadderRevision:String(world.revision)},contains:()=>true};const button={dataset:{homeLadderAction:key},connected:true,getClientRects:()=>[{}],closest:()=>box};bindLadder({querySelectorAll:()=>[button]});return button},use:useHomeLadder};"
].join('\n'));
assert(slice.length>4500);
let count=0;
for(const p in profiles)for(const age of ['juvenile','adult'])for(const color of ['white','cinnamon','silver','sakura']){
 const original=createWorld(Date.UTC(2026,11,18,0),42);
 const id=createBird(original,{home:'resident',name:original.birds[0].name,stage:age,color}).id;
 original.decor.lifetimePoints=480;original.decor.inventory.push({id:'toy-sky-lovely',slot:'toy',color:'sky',tier:'lovely'});original.decor.equipped.toy='toy-sky-lovely';
 const target=original.birds.find(b=>b.id===id);Object.assign(target,profiles[p]);target.needs.food=target.needs.energy=90;target.action={kind:'rest',target:null,startedTick:original.tick};validateWorld(original);
 const raw=serializeWorld(original);
 for(const mode of ['same','stale-save','bird','background','hidden','sheet','view','detached','forged','duplicate']){
  const w=parseSave(raw),b=w.birds.find(b=>b.id===id);
  const store={exportSnapshot:async()=>raw},ctrl=make(w,b,ladder,store,isAlive,lifeStatus);
  await ctrl.use(ctrl.btn('open'));assert(ctrl.turn());
  await ctrl.use(ctrl.btn('wait'));const prior=ctrl.turn();assert(prior.frame.settled);
  let resume;store.exportSnapshot=()=>new Promise(r=>resume=r);
  const btn=ctrl.btn('bird-choice'),first=ctrl.use(btn);
  if(mode==='detached')btn.connected=false;
  if(mode==='forged')btn.dataset.homeLadderAction='invite';
  ctrl.change(mode);
  const after=structuredClone(w);after.decor.equipped.toy='toy-mint-cozy';
  resume(mode==='stale-save'?serializeWorld(after):raw);await first;
  if(mode==='duplicate'){store.exportSnapshot=async()=>raw;await ctrl.use(btn);}
  if(mode==='same'||mode==='duplicate'){assert(ctrl.turn().selfUsed);assert.equal(ctrl.turn().seq,2);assert.equal(ctrl.views(),3)}
  else if(mode==='stale-save'){assert.equal(ctrl.turn(),undefined);assert.equal(ctrl.polls(),1)}
  else {assert.equal(ctrl.turn(),prior);assert.equal(ctrl.views(),2)}
  assert.equal(serializeWorld(w),raw);count++;
 }
}
console.log({count});
