import fs from 'node:fs';
import assert from 'node:assert/strict';
import {homeFurnitureOptions,homeFurnitureChoice,homeToyInterest} from './src/home-care-response.js';
import {advanceObservedWorld} from './src/away-session.js';
import {TOY_DISCOVERY_IDS} from './src/home-toy-discovery.js';
import {startToyObservation,answerToyObservation,TOY_OBSERVATION_IDS} from './src/home-toy-observation.js';
import {toyWorld} from './tests/fixtures/toy-observation.js';
import {parseSave,serializeWorld,validateWorld} from './src/engine.js';
const src=fs.readFileSync('src/game.js','utf8');
function slice(a,b){const i=src.indexOf(a),j=src.indexOf(b,i+1);assert(i>=0&&j>i);return src.slice(i,j);}
const code=slice('  function noticeObservationContext','  function noticeObservationScene')+slice('  function homeFurnitureContext','  // Continue only')+slice('  let toyStudy=null','  function studyActor');
const deps={homeFurnitureOptions,homeFurnitureChoice,homeToyInterest,advanceObservedWorld,startToyObservation,answerToyObservation,TOY_DISCOVERY_IDS,TOY_OBSERVATION_IDS,parseSave,serializeWorld,validateWorld,assert};
const check=new Function(...Object.keys(deps),'world','source','choiceIndex','mode',`
let selected=world.birds[0].id,homeFurnitureTurn=null,noticeObservationTurn=null,careGeneration=1;
const alive=true,sheetOpen=true,panel='garden',fieldViewRequest=1,document={hidden:false,body:{dataset:{}}},endingPlayer=null,homeGoodbyePending=false,growthHomeAvailable=()=>true,chosen=()=>world.birds[0],currentSet=w=>JSON.stringify(w.decor.equipped);
const homeSwing=null,homeBath=null,homeLadder=null,perchTurn=null,homeBoat=null,homeRain=null,homeDew=null,fieldPending=false,economyPending=false,error='',careRub=null,currentHomeResponse=()=>null;
const states=new Map([[selected,'noticed']]),toyLookStates=()=>states;
`+code+`
const b=chosen(),view=homeFurnitureContext(b),picks=[world.decor.equipped.bath,world.decor.equipped.toy];
const ctx=source==='noticed'?noticeObservationContext(b).context:{source,picks,viewKey:view.key};
const plan=startToyObservation(world,b,ctx);assert(plan);
const option=plan.options[choiceIndex];
const reply=option?answerToyObservation(world,b,ctx,plan.key,option.id):null;
if(source==='noticed')noticeObservationTurn={key:plan.key,states,reply};
else homeFurnitureTurn={key:view.key,worldId:world.worldId,revision:world.revision,picks,observation:{key:plan.key,reply}};
const start=world.lastUpdated;
for(let i=1;i<=5;i++){
 const previous=captureStudy();assert(previous,'observation not captured');
 const old=world;world=parseSave(serializeWorld(old));advanceObservedWorld(world,start+3000*i);assert.notEqual(old.revision,world.revision);
 homeFurnitureTurn=noticeObservationTurn=null;
 if(mode==='hidden')document.hidden=true;
 if(mode==='changed')world.decor.equipped.toy='toy-peach-cozy';
 if(mode==='different')selected='other';
 if(mode==='hungry')chosen().needs.food=10;
 if(mode==='closed')careGeneration++;
 if(mode==='ended')states.set(selected,'done');
 const before=JSON.stringify(world);
 resumeStudy(previous);assert.equal(JSON.stringify(world),before);
 const restored=source==='noticed'?noticeObservationTurn:homeFurnitureTurn?.observation;
 if(mode!=='normal'){assert(!restored);break;}
 assert(restored);assert.notEqual(restored.key,plan.key);
 const freshContext=source==='noticed'?noticeObservationContext(chosen()).context:{source,picks,viewKey:homeFurnitureContext(chosen()).key};
 const again=startToyObservation(world,chosen(),freshContext);assert.equal(restored.key,again.key);
 assert.equal(answerToyObservation(world,chosen(),freshContext,plan.key,plan.options[0].id),null);
 assert.deepEqual(restored.reply,reply?{...reply,key:again.key}:null);
 assert(answerToyObservation(world,chosen(),freshContext,again.key,plan.options[1].id));
 validateWorld(world);
}
`);
let passed=0,blocked=0;
for(const id of TOY_OBSERVATION_IDS)for(const paused of [true,false])for(const source of ['noticed','furniture'])for(const i of [-1,0,1]){
 for(const profile of source==='noticed'?['quiet','curious']:['curious']){
  for(const mode of ['normal','hidden','changed','different','hungry','closed',...(source==='noticed'?['ended']:[])]){
   const {world}=toyWorld(id,profile);world.paused=paused;
   check(...Object.values(deps),world,source,i,mode);
   if(mode==='normal')passed++;else blocked++;
  }
 }
}
console.log({passed,blocked});
