import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createWorld,parseSave,serializeWorld} from './src/engine.js';
import {homeFurnitureOptions,homeFurnitureChoice,homeToyInterest} from './src/home-care-response.js';
import {currentToyDiscovery,openToyDiscovery,advanceToyDiscovery,TOY_DISCOVERY_IDS} from './src/home-toy-discovery.js';
import {advanceObservedWorld} from './src/away-session.js';
import {profiles} from './fixtures/toy-discovery-fixture.js';
const src=fs.readFileSync('src/game.js','utf8');
const snippet=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i+1);assert(i>0&&j>i);return src.slice(i,j)};
const methods=snippet('  function homeFurnitureContext','  // Continue only')+snippet('  let toyStudy=null','  function studyActor');
const setup=`let selected=world.birds[0].id,homeFurnitureTurn=null;
const alive=true,fieldViewRequest=3,careGeneration=4,sheetOpen=true,panel='garden',growthHomeAvailable=()=>true,homeGoodbyePending=false,document={hidden:false,body:{dataset:{}}},endingPlayer=null;
const homeSwing=null,homeBath=null,homeLadder=null,perchTurn=null,noticeObservationTurn=null,homeRain=null,homeDew=null,homeBoat=null,fieldPending=false,economyPending=false,awayReturnRequest=null,error='',busy=1,pollFlight={};
const toyLookStates=()=>new Map([[selected,'noticed']]),chosen=()=>world.birds[0],currentSet=w=>JSON.stringify(w.decor.equipped);
`;
const run=new Function('world','source','homeFurnitureOptions','homeFurnitureChoice','homeToyInterest','currentToyDiscovery','openToyDiscovery','advanceToyDiscovery','TOY_DISCOVERY_IDS','assert','advanceObservedWorld','serializeWorld','parseSave','mode',setup+methods+`
const b=chosen(),view=homeFurnitureContext(b);
if(source==='furniture'){
 const picks=[world.decor.equipped.toy,world.decor.equipped.bath];
 if(homeFurnitureChoice(world,b,picks).slot!=='toy')return false;
 homeFurnitureTurn={key:view.key,worldId:world.worldId,revision:world.revision,picks};
}
const ctx=studyContext(b,source,0),t=openToyDiscovery(world,b,ctx,studyGates);
assert(t);
toyStudy={source,turn:advanceToyDiscovery(world,b,ctx,studyGates,t,t.token,'bird-choice')};
const first=toyStudy.turn.reply,at=world.lastUpdated;
for(let i=1;i<=5;i++){
 let w=parseSave(serializeWorld(world));
 const previous=captureStudy();
 assert(previous);
 advanceObservedWorld(w,at+i*3000);
 assert.notEqual(w.revision,world.revision);
 if(mode==='stale')studySerial++;
 if(mode==='target')selected='another-bird';
 if(mode==='hungry')w.birds[0].needs.food=20;
 if(mode==='moved')w.decor.equipped.toy='toy-sky-cozy';
 if(mode==='closed')document.hidden=true;
 const expected=JSON.stringify(w);
 world=w;toyStudy=null;homeFurnitureTurn=null;
 resumeStudy(previous);
 assert.equal(JSON.stringify(w),expected);
 if(mode!=='poll'){assert.equal(toyStudy,null);break;}
 assert(toyStudy,source+' '+i);
 assert.deepEqual(toyStudy.turn.reply,first);
 const next=studyContext(chosen(),source,studySerial);
 assert(currentToyDiscovery(world,chosen(),next,studyGates,toyStudy.turn));
 const other=first.partId==='part-1'?'part-2':'part-1';
 assert.equal(advanceToyDiscovery(world,chosen(),next,studyGates,toyStudy.turn,toyStudy.turn.token,other).stage,'finish');
}
return true;`);
let counts={};
for(const id of TOY_DISCOVERY_IDS)for(const profile of Object.values(profiles))for(const source of ['ask','noticed','furniture'])for(const mode of ['poll','target','stale','hungry','moved','closed']){
 let w=createWorld(1798640000000,4711),b=w.birds[0];Object.assign(b,structuredClone(profile));b.needs.energy=b.needs.food=90;
 w.decor.lifetimePoints=500;const [slot,color,tier]=id.split('-');w.decor.inventory.push({id,slot,color,tier});w.decor.equipped.toy=id;
 if(run(w,source,homeFurnitureOptions,homeFurnitureChoice,homeToyInterest,currentToyDiscovery,openToyDiscovery,advanceToyDiscovery,TOY_DISCOVERY_IDS,assert,advanceObservedWorld,serializeWorld,parseSave,mode))counts[mode]=(counts[mode]||0)+1;
}
for(const x of ['poll','target','stale','hungry','moved','closed'])assert.equal(counts[x],139);
console.log(counts);
