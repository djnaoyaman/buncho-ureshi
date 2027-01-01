import {createLegacyEdWorld as createWorld} from './fixtures/legacy-ed-world.js';
import assert from 'node:assert/strict';
import {createBird,validateWorld,serializeWorld,parseSave,economyToken,travelTo} from '../src/engine.js';
import {encounterSystem} from '../src/encounters.js';
import {guestToken,commitGuestChoice} from '../src/guest-journey.js';
import {GUEST_HOMES} from '../src/guest-friend-story-data.js';
import {guestGardenDiaryRows} from '../src/guest-garden-recall.js';
const NOW=Date.UTC(2026,11,30);
const clone=w=>parseSave(serializeWorld(w));
const ui=(panel,selected)=>({panel,selected,view:11,now:NOW,busy:false,pendingReturn:false,crowPending:false});
function step(w,id,key,panel,action,extra={}){
  const context=ui(panel,id);
  const token=guestToken(w,context,{dataset:{guestKey:key,guestAction:action,...extra}});
  const result=commitGuestChoice(w,token,context);
  assert.ok(result,[id,key,panel,action].join('/'));
  return clone(result.world);
}
// Exact native garden route used by ordinary guest-friend approach/selection.
function nativeArrival(w,id,key){
  const next={...w,encounters:structuredClone(w.encounters)};
  assert.equal(encounterSystem.selectGarden(next,GUEST_HOMES[key].gardenId,economyToken(w)).changed,true);
  const attendees=next.encounters.gardenFriends.attendees;
  if(!attendees.includes(id))attendees.push(id);
  validateWorld(next);return clone(next);
}
function leave(w){
  travelTo(w,'home');
  assert.equal(encounterSystem.leaveGarden(w,economyToken(w)).changed,true);
  return clone(w);
}
function bookmark(w,id,key,index){
  const home=GUEST_HOMES[key],cue=home.cues[index],play=home.plays.find(p=>p.id===cue.playId);
  w=step(w,id,key,'friends','meet',{guestDestination:key});
  w=step(w,id,key,'outdoors','meet',{guestCue:cue.id});
  w=step(w,id,key,'outdoors','garden-play',{guestCue:cue.id,guestChoice:'chat'});
  w=leave(w);
  w=step(w,id,key,'friends','visit',{guestDestination:key});
  w=step(w,id,key,'friend-visit','home-play',{guestPlay:play.id,guestChoice:'watch'});
  return step(w,id,key,'friend-visit','return');
}
function fixture(){
  let w=createWorld(NOW,42);
  const other=createBird(w,{home:'resident',name:'エド',sex:'female'});
  assert.equal(other.id,'b2');
  w=bookmark(w,'b1','finches',0);
  w=bookmark(w,'b1','cockatiel',0);
  w=bookmark(w,'b2','finches',1);
  w=bookmark(w,'b2','cockatiel',1);
  w.settings.careSound=false;w.settings.motion=false;
  validateWorld(w);
  return clone(w);
}
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {renderGuestGardenRecallDiary} from '../src/guest-garden-recall-ui.js';
const source=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
const begin='  function recallDiaryReady(){',end='  function bindGuestRecall(overlay){';
const block=source.slice(source.indexOf(begin),source.indexOf(end));
assert(block.startsWith(begin)&&block.includes('function recallDiaryMarkup'));
const decl=`const {world,selected,diaryBird,busy,fieldPending,pollFlight,alive,pagePresent,root,panel,sheetOpen,document,endingPlayer,awayReturnRequest,economyPending,careRub}=host;
const recallDiaryView=()=>({view:11,selected,panel,now:NOW,busy:false,pendingReturn:false,crowPending:false,diaryBird});`;
const invoke=new Function('host','renderGuestGardenRecallDiary','NOW','birdId',decl+block+'\nreturn recallDiaryMarkup(birdId);');
const createHost=(w,extra={})=>({world:w,selected:'b1',diaryBird:null,busy:0,fieldPending:false,pollFlight:null,
  alive:true,pagePresent:true,root:{isConnected:true},panel:'diary',sheetOpen:false,document:{hidden:false,body:{dataset:{}}},endingPlayer:null,awayReturnRequest:null,economyPending:false,careRub:null,...extra});
const count=(s,regex)=>[...s.matchAll(regex)].length;
const controls=s=>count(s,/data-guest-recall-mode="/g);
const rows=s=>count(s,/data-guest-garden-memory="/g);
const render=(w,extra={},id=null)=>{const raw=serializeWorld(w),html=invoke(createHost(w,extra),renderGuestGardenRecallDiary,NOW,id);assert.equal(serializeWorld(w),raw,'entire save unchanged');return html;};
test('official 4-memory fixture and exact host markup, idle numeric busy=0 => four controls',()=>{
 const w=fixture(),html=render(w);assert.equal(rows(html),4);assert.equal(controls(html),4);
 assert.equal(count(html,/data-guest-recall-key="f3g:[^"]+:b1:/g),4);assert.equal(count(html,/data-guest-recall-key="f3g:[^"]+:b2:/g),0);
});
test('official 4-memory fixture, same-named b2 personal diary offers exactly own 4 controls',()=>{
 const w=fixture(),html=render(w,{diaryBird:'b2'},'b2');assert.equal(rows(html),2);assert.equal(controls(html),4);
 assert.equal(count(html,/data-guest-recall-key="f3g:[^"]+:b2:/g),4);
});
test('own in-flight poll may preserve controls; current non-poll write cannot',()=>{
 const w=fixture();assert.equal(controls(render(w,{busy:1,pollFlight:{promise:Promise.resolve()}})),4);
 assert.equal(controls(render(w,{busy:1})),0);assert.equal(controls(render(w,{busy:2,pollFlight:null})),0);
});
for(const [label,extra] of Object.entries({fieldPending:{fieldPending:true},awayReturnRequest:{awayReturnRequest:{at:NOW}},economyPending:{economyPending:true},hidden:{document:{hidden:true,body:{dataset:{}}}},sheetOpen:{sheetOpen:true},pageAbsent:{pagePresent:false},ending:{endingPlayer:{active:()=>true}},blocked:{document:{hidden:false,body:{dataset:{gameViewBlocked:'1'}}}},careRub:{careRub:{}}})){
 test(label+' remains read-only, historical records preserved',()=>{const html=render(fixture(),extra);assert.equal(rows(html),4);assert.equal(controls(html),0);});
}
test('strict capacity / hunger guard unchanged and historical rows preserved',()=>{
 const w=fixture();w.guestFriendships.seq=Number.MAX_SAFE_INTEGER;validateWorld(w);
 assert.equal(rows(render(w)),4);assert.equal(controls(render(w)),0);
 const hungry=fixture();hungry.birds[0].needs.food=39;validateWorld(hungry);
 assert.equal(rows(render(hungry)),4);assert.equal(controls(render(hungry)),0);
});

