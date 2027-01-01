import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createWorld,createBird,validateWorld,parseSave,serializeWorld,findBird,economyToken,bumpRevision,renameBird} from './src/engine.js';
import {getProtagonistId} from './src/protagonist.js';
import {homeFurnitureOptions,homeFurnitureChoice,homeToyInterest} from './src/home-care-response.js';
import {currentToyDiscovery,openToyDiscovery,advanceToyDiscovery,TOY_DISCOVERY_IDS} from './src/home-toy-discovery.js';
import {advanceObservedWorld} from './src/away-session.js';
import {awayViewKey} from './src/away-reports.js';
import {syncCollectionEndings} from './src/collection-endings.js';
import {openGameStore,STORAGE_KEY,saveErrorKind} from './src/game-store.js';
import {profiles} from './fixtures/toy-discovery-fixture.js';
const src=fs.readFileSync('src/game.js','utf8');
const snippet=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i+1);assert(i>=0&&j>i);return src.slice(i,j)};
const sections=snippet('  function homeFurnitureContext','  // Continue only')+snippet('  let toyStudy=null','  function studyActor')+snippet('  const latest = (w,{preserveEncore=false}={}) =>','  audio.setEnabled(careSoundEnabled());\n  async function mutate')+snippet('  async function poll(returning=false,encoreExternal=false)','  function rememberPresence');
const setup=`
let selected=world.birds[0].id,homeFurnitureTurn=null,now=world.lastUpdated,store=rawStore;
let alive=true,fieldViewRequest=3,careGeneration=4,sheetOpen=true,panel='garden',awayReturnRequest=null,error='',busy=0,pollFlight=null,refreshPending=false,pressed=false;
const growthHomeAvailable=()=>world.field.place==='home'&&!world.encounters.garden.open&&!world.encounters.raptor.active;
let document={hidden:false,body:{dataset:{}}},endingPlayer=null;
let homeSwing=null,homeBath=null,homeLadder=null,perchTurn=null,noticeObservationTurn=null,homeRain=null,homeDew=null,homeBoat=null,fieldPending=false,economyPending=false,homeGoodbyePending=false,homeResponse=null;
let independenceDialogToken=null,successorDialogToken=null,adoptionDialogToken=null,seatPlay=null,wish=null,lastInteractionAt=now;
// This older toy-observation-specific fixture has no active B08 view.
let encoreOwner=null,encorePending=null,encoreNotice=0,friendVisit=null;
// No garden diary or recall-arrival DOM is mounted in this home-study fixture.
let guestRecallRender=null,guestRecallArrival=null;
// No B08 DOM exists in this fixture; only its exact empty-view lookup is supported.
const root={querySelectorAll(selector){assert.equal(selector,'.game-bird-sheet[open] [data-home-signal-offer] [data-signal-answer]');return []}},nativeSignalButtons=new WeakMap();
const clearEncore=()=>{encoreOwner=null;encorePending=null};
let lastReply='',replyBird=null;
const toyLookStates=()=>new Map([[selected,'noticed']]),chosen=()=>findBird(world,selected);
const currentSet=w=>JSON.stringify({items:Object.values(w.decor.equipped),gap:null});
const clearPerch=()=>{perchTurn=null},clearHomeResponse=()=>{},cancelCareEffects=()=>{toyStudy=null;homeFurnitureTurn=null;careGeneration++};
const audio={setEnabled(){}},careSoundEnabled=()=>false;
const refreshSwingOffer=()=>{},interactionActive=()=>pressed,render=()=>{refreshPending=false},syncFriendshipMovieOffer=()=>{};
const Date={now:()=>now};
`;
const testBody=`
 const bird=chosen(),view=homeFurnitureContext(bird),picks=[world.decor.equipped.toy,world.decor.equipped.bath];
 if(source==='furniture'&&homeFurnitureChoice(world,bird,picks)?.slot!=='toy')return false;
 if(source==='furniture')homeFurnitureTurn={key:view.key,worldId:world.worldId,revision:world.revision,picks};
 let ctx=studyContext(bird,source,0),turn=openToyDiscovery(world,bird,ctx,studyGates);
 if(!turn)return false;
 turn=advanceToyDiscovery(world,bird,ctx,studyGates,turn,turn.token,'bird-choice');assert(turn);toyStudy={source,turn};
 const original=structuredClone(turn.reply),start=now,originalRev=world.revision;
 for(let i=1;i<=5;i++){
  now=start+i*3000;
  let baseline=parseSave(await rawStore.exportSnapshot());
  if(mode==='external-revision'){renameBird(baseline,baseline.birds[0].id,'別の名前');storage.setItem(STORAGE_KEY,serializeWorld(baseline));}
  if(mode==='external-same-revision'){const rev=baseline.revision;renameBird(baseline,baseline.birds[0].id,'別の名前');baseline.revision=rev;storage.setItem(STORAGE_KEY,serializeWorld(baseline));}
  if(mode==='target')selected=world.birds[1].id;
  if(mode==='gesture')pressed=true;
  let expected=structuredClone(baseline);
  advanceObservedWorld(expected,now,{returning:mode==='return',active:true,advance:true,observedAt:now});
  syncCollectionEndings(expected);
  await poll(mode==='return');
  assert.equal(error,'',error);
  assert.deepEqual(parseSave(await rawStore.exportSnapshot()),expected,'unexpected persisted fields');
  assert.deepEqual(world,expected);
  if(mode!=='normal'){
   if(toyStudy!==null){
     const cur=chosen(),valid=currentToyDiscovery(world,cur,studyContext(cur,source,studySerial),studyGates,toyStudy.turn);
     assert(!valid,'stale reply still valid '+mode);
   }
   return {cleared:toyStudy===null};
  }
  assert(toyStudy,'clock removed observation at '+i+' '+source);
  assert.deepEqual(toyStudy.turn.reply,original);
  const activeCtx=studyContext(chosen(),source,studySerial);
  assert(currentToyDiscovery(world,chosen(),activeCtx,studyGates,toyStudy.turn));
  assert(advanceToyDiscovery(world,chosen(),activeCtx,studyGates,toyStudy.turn,toyStudy.turn.token,original.partId==='part-1'?'part-2':'part-1'));
 }
 return {revDelta:world.revision-originalRev};
`;
const deps={findBird,getProtagonistId,economyToken,homeFurnitureOptions,homeFurnitureChoice,homeToyInterest,currentToyDiscovery,openToyDiscovery,advanceToyDiscovery,TOY_DISCOVERY_IDS,advanceObservedWorld,awayViewKey,syncCollectionEndings,saveErrorKind,parseSave,serializeWorld,bumpRevision,renameBird,STORAGE_KEY,assert};
const createRun=Object.getPrototypeOf(async function(){}).constructor;
const run=new createRun('world','rawStore','storage','source','mode',...Object.keys(deps),setup+sections+testBody);
const counts={},failures=[];
for(const paused of [true,false])for(const id of ['toy-aqua-lovely','toy-sky-special'])for(const profile of [profiles.curious,profiles.quiet])for(const source of ['ask','noticed','furniture'])for(const mode of ['normal','external-revision','external-same-revision','target','gesture','return']){
 let w=createWorld(1798640000000,4711),b=w.birds[0];w.paused=paused;Object.assign(b,structuredClone(profile));b.needs.energy=b.needs.food=90;b.action={kind:'rest',target:null,startedTick:w.tick};
 const twin=createBird(w,{stage:'juvenile',color:'silver',name:b.name,home:'resident'});twin.needs.energy=twin.needs.food=90;twin.action={kind:'rest',target:null,startedTick:w.tick};
 w.decor.lifetimePoints=500;const [slot,color,tier]=id.split('-');w.decor.inventory.push({id,slot,color,tier});w.decor.equipped.toy=id;validateWorld(w);
 const mem=new Map([[STORAGE_KEY,serializeWorld(w)]]);
 const storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)};
 const rawStore=await openGameStore({localStorage:storage,navigator:{locks:{request:async(_n,_o,fn)=>typeof _o==='function'?_o():fn()}}});assert.equal(rawStore.mode,'locked-local');
 // Actual store read, as in mountGame. Baseline raw is synthetic, and every operation is verified.
 w=await rawStore.transact(x=>x);
 try{
  const result=await run(w,rawStore,storage,source,mode,...Object.values(deps));
  if(result!==false){const key=[paused?'paused':'live',mode].join('/');counts[key]=(counts[key]||0)+1;if(result.cleared===false)console.log('STALE BLOCKED BUT RETAINED',key,source,id,profile.preference);}
 }catch(e){failures.push({paused,id,source,mode,mood:profile.preference,error:e.message});}
 rawStore.close();
}
console.log(JSON.stringify({counts,failures},null,2));
if(failures.length)process.exitCode=1;
