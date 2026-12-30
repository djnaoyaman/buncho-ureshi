import test from 'node:test';
import assert from 'node:assert/strict';
import {B02_REST_ENTRY_IDS,capturePerchRestNotice,bindPerchRestNoticeToSheet,perchRestSheetOffer,perchRestRectVisible} from '../src/home-perch-rest-entry.js';
import {toyWorld,profiles,freezeTree} from './fixtures/toy-observation.js';
import {createBird,serializeWorld,parseSave,validateWorld} from '../src/engine.js';
import {homeFurnitureChoice,homeToyInterest} from '../src/home-care-response.js';
import {startToyObservation} from '../src/home-toy-observation.js';
const box=(left,top,width,height)=>({left,top,right:left+width,bottom:top+height});
function make(itemId,profile='quiet',stage='adult'){
 const {world,bird,notice}=toyWorld('toy-lemon-cozy',profile,stage);
 const [,color,tier]=itemId.split('-');
 if(!world.decor.inventory.some(i=>i.id===itemId))world.decor.inventory.push({id:itemId,slot:'perch',color,tier});
 world.decor.equipped.perch=itemId;validateWorld(world);
 const shared={allowed:true,parentViewKey:'room-generation-4',selectedBirdId:bird.id};
 const room={...shared,phase:'room',renderedBirdId:bird.id,renderedPerchId:itemId,
  birdRect:box(18,70,44,48),perchRect:box(70,100,96,44),clip:box(0,0,320,400)};
 const sheet={...shared,phase:'sheet',sheetKey:'sheet-generation-1'};
 return {world,bird,room,sheet,notice};
}
for(const id of B02_REST_ENTRY_IDS)for(const profile of Object.keys(profiles))for(const stage of ['adult','juvenile']){
 test(`${id}/${profile}/${stage}: optional notice, old play unchanged, authentic save unchanged`,()=>{
  const {world,bird,room,sheet,notice}=make(id,profile,stage);
  const before=serializeWorld(world);assert.equal(serializeWorld(parseSave(before)),before);
  const json=JSON.stringify(world),toy=homeToyInterest(world,bird),b01=startToyObservation(world,bird,notice);
  const options=[world.decor.equipped.toy,world.decor.equipped.bath],oldChoice=homeFurnitureChoice(world,bird,options);
  freezeTree(world);freezeTree(room);freezeTree(sheet);
  const n=capturePerchRestNotice(world,bird,room);assert.ok(n);assert.equal(n.itemId,id);
  assert.equal(perchRestSheetOffer(world,bird,sheet,n),null);
  const bound=bindPerchRestNoticeToSheet(world,bird,sheet,n);assert.ok(bound);
  const offer=perchRestSheetOffer(world,bird,sheet,bound);assert.ok(offer);assert.equal(offer.birdId,bird.id);
  assert.equal(offer.itemId,id);assert.equal(offer.canStop,true);assert.equal(offer.observedRest,true);
  assert.deepEqual(perchRestSheetOffer(world,bird,sheet,bound),offer);
  assert.equal(perchRestSheetOffer(world,bird,{...sheet,sheetKey:'new-sheet'},bound),null);
  assert.equal(bindPerchRestNoticeToSheet(world,bird,{...sheet,sheetKey:'new-sheet'},bound),null);
  if(profile==='quiet'){assert.notEqual(oldChoice?.itemId,id);assert.ok(offer);}
  assert.deepEqual(homeToyInterest(world,bird),toy);assert.deepEqual(startToyObservation(world,bird,notice),b01);
  assert.deepEqual(homeFurnitureChoice(world,bird,options),oldChoice);
  for(const forbidden of ['action','reward','gold','save','journal','clock','points'])assert.ok(!Object.hasOwn(offer,forbidden));
  assert.equal(JSON.stringify(world),json);assert.equal(serializeWorld(world),before);
 });
}
for(const [description,mutate] of [
 ['low energy',(w,b)=>{b.needs.energy=59;}],['hunger',(w,b)=>{b.needs.food=59;}],
 ['nest',(w,b)=>{b.action.kind='nest';}],['targeted action',(w,b)=>{b.action.target='other';}],
 ['visitor',(w,b)=>{b.home='visitor';}],['departed',(w,b)=>{b.home='departed';}],
 ['chick',(w,b)=>{b.stage='chick';}],['outside',w=>{w.field.place='komorebi';}],
 ['wrong home host',w=>{w.field.hostId='b999';}],['garden',w=>{w.encounters.garden.open=true;}],['raptor',w=>{w.encounters.raptor.active={hostile:false};}],
 ['encounter',w=>{w.encounters.active={};}],['queued encounter',w=>{w.encounters.queue=[{}];}],
 ['F3 visit active',w=>{w.guestFriendships={active:{birdId:w.birds[0].id}};}],
 ['injury',(w,b)=>{w.lifecycle.birds.find(s=>s.birdId===b.id).condition={kind:'injury'};}],
 ['death',(w,b)=>{w.lifecycle.birds.find(s=>s.birdId===b.id).death={tick:0};}],
 ['equipped mismatch',w=>{w.decor.equipped.perch='perch-mint-cozy';}],
 ['unowned',w=>{w.decor.inventory=w.decor.inventory.filter(i=>i.id!==w.decor.equipped.perch);}],
 ['tier spoof',w=>{w.decor.inventory.find(i=>i.id===w.decor.equipped.perch).tier='lovely';}],
 ['color spoof',w=>{w.decor.inventory.find(i=>i.id===w.decor.equipped.perch).color='mint';}],
 ['duplicate item',w=>{w.decor.inventory.push({...w.decor.inventory.find(i=>i.id===w.decor.equipped.perch)});}],
 ['bad numeric',(w,b)=>{b.needs.energy=NaN;}]
])test(`invalid condition rejects capture and an earlier notice: ${description}`,()=>{
 const {world,bird,room,sheet}=make('perch-cream-cozy');
 const n=bindPerchRestNoticeToSheet(world,bird,sheet,capturePerchRestNotice(world,bird,room));assert.ok(n);mutate(world,bird);
 const before=JSON.stringify(world);assert.equal(capturePerchRestNotice(world,bird,room),null);
 assert.equal(perchRestSheetOffer(world,bird,sheet,n),null);assert.equal(JSON.stringify(world),before);
});
for(const [description,mutate] of [
 ['revision',w=>{w.revision++;}],['world',w=>{w.worldId+='-replacement';}],
 ['generation',(w,b)=>{b.bornTick++;}],['trait',(w,b)=>{b.personality.curiosity++;}],
 ['stage',(w,b)=>{b.stage='juvenile';}],['rest action start',(w,b)=>{b.action.startedTick++;}],
 ['energy',(w,b)=>{b.needs.energy--;}]
])test(`old notice invalidated by ${description}`,()=>{
 const {world,bird,room,sheet}=make('perch-peach-cozy');const n=bindPerchRestNoticeToSheet(world,bird,sheet,capturePerchRestNotice(world,bird,room));assert.ok(n);
 mutate(world,bird);assert.equal(perchRestSheetOffer(world,bird,sheet,n),null);
});
test('same-name individual, copy, prior gear and parent view cannot reuse notice',()=>{
 const {world,bird,room,sheet}=make('perch-peach-cozy');const other=createBird(world,{name:bird.name,stage:'adult',home:'resident'});
 const n=bindPerchRestNoticeToSheet(world,bird,sheet,capturePerchRestNotice(world,bird,room));assert.ok(n);
 assert.equal(perchRestSheetOffer(world,{...bird},sheet,n),null);
 assert.equal(perchRestSheetOffer(world,other,{...sheet,selectedBirdId:other.id},n),null);
 assert.equal(perchRestSheetOffer(world,bird,{...sheet,parentViewKey:'other-room'},n),null);
 assert.equal(perchRestSheetOffer(world,bird,sheet,{...n,itemId:'perch-cream-cozy'}),null);
});
test('render geometry, actual equipped item and controller guards fail closed; good visible crop works',()=>{
 const {world,bird,room,sheet}=make('perch-rose-cozy');const n=bindPerchRestNoticeToSheet(world,bird,sheet,capturePerchRestNotice(world,bird,room));
 assert.ok(n);assert.equal(capturePerchRestNotice(world,bird,{...room,birdRect:box(-43,5,44,44)}),null);
 assert.equal(capturePerchRestNotice(world,bird,{...room,perchRect:box(301,90,96,44)}),null);
 assert.equal(capturePerchRestNotice(world,bird,{...room,renderedPerchId:'perch-cream-cozy'}),null);
 assert.equal(capturePerchRestNotice(world,bird,{...room,renderedBirdId:'other'}),null);
 assert.equal(capturePerchRestNotice(world,bird,{...room,phase:'sheet'}),null);
 assert.equal(capturePerchRestNotice(world,bird,{...room,allowed:false}),null);
 assert.equal(perchRestSheetOffer(world,bird,{...sheet,allowed:false},n),null);
 assert.equal(perchRestSheetOffer(world,bird,{...sheet,phase:'room'},n),null);
 assert.equal(perchRestSheetOffer(world,bird,{...sheet,sheetKey:''},n),null);
 assert.ok(capturePerchRestNotice(world,bird,{...room,perchRect:box(296,100,96,44)}));
 for(const bad of [null,{},box(0,0,0,1),box(0,0,1,0),box(0,0,Infinity,4)])assert.equal(perchRestRectVisible(bad,room.clip),false);
});
test('starter mint branch remains exclusively existing game, no B02 rest entry',()=>{
 const {world,bird,room}=make('perch-mint-cozy');assert.equal(capturePerchRestNotice(world,bird,room),null);
});
test('energy/food threshold 60 and unmodified explicit stop behavior',()=>{
 const {world,bird,room,sheet}=make('perch-cream-cozy');bird.needs.energy=60;bird.needs.food=60;
 const before=JSON.stringify(world),n=bindPerchRestNoticeToSheet(world,bird,sheet,capturePerchRestNotice(world,bird,room));assert.ok(n);
 assert.ok(perchRestSheetOffer(world,bird,sheet,n)?.canStop);assert.equal(JSON.stringify(world),before);
});
