import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {fixture,deepFreeze} from './garden-memory-fixture.js';
import {gardenMemoryOptions,memoryTrailToken,compareGardenMemories} from '../src/garden-memory-trail.js';
import {comparisonWaterCardLinks} from '../src/garden-comparison-card-links.js';
const game=fs.readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
const part=(a,b)=>{let i=game.indexOf(a),j=game.indexOf(b,i+1);assert.ok(i>=0&&j>i);return game.slice(i,j)};
const code=part('  function trailWaterReturn(','  function waterDiary(')+part('  function trailDiary(','  function diary(fullLoaded)');
const make=new Function('d',`
 const {world,comparisonWaterCardLinks,gardenMemoryOptions,memoryTrailToken,compareGardenMemories}=d;
 let fieldViewRequest=1,trailPick={world:world.worldId,id:'b1',view:1,a:'e2',b:'e3'},alive=true,panel='diary',sheetOpen=false,fieldPending=false,economyPending=false,busy=false;
 let subject='b1',focus=null,foreign=false,old=false,disabled=false,settle=async()=>true;
 const document={hidden:false,body:{dataset:{}},getElementById:id=>native[id]},endingPlayer={active:()=>false};
 const diaryBirdId=()=>subject,settlePresentationPoll=()=>settle(),allBirds=w=>[...w.birds,...w.archive],
 escape=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;'),diaryDiscoveryBirdLabel=p=>p.name,trailPlan=()=>null;
 const f=name=>({focus(){focus=name},scrollIntoView(){}});
 const native={};for(const id of ['e2','e3','e5','e7'])native['game-water-diary-'+id]={open:false,dataset:{waterDiaryCard:id},querySelector:()=>f(id),closest:()=>({dataset:{diaryFocus:foreign?'other':subject}}),contains:()=>true};
 const trail={open:true,dataset:{trail:'b1',trailWorld:world.worldId,trailView:'1',trailRev:String(world.revision)},contains:()=>true,querySelector:()=>f('comparison')};
 const root={contains:n=>!old&&!!n,querySelectorAll:()=>[trail],querySelector:()=>f('comparison')};
 const render=()=>{},commitHomePairGuide=()=>{throw Error('unexpected mutation')};
 ${code}
 const click=key=>pickTrail({dataset:{trailPick:key},disabled,closest:()=>trail}),back=id=>returnTrailWater({disabled,dataset:{trailReturn:id,trailReturnView:'1',trailReturnWorld:world.worldId,trailReturnRev:String(world.revision)},closest:()=>native['game-water-diary-'+id]});
 return {click,back,html:()=>trailDiary(world,subject),returnHtml:id=>trailWaterReturn(world,subject,id),focus:()=>focus,isOpen:id=>native['game-water-diary-'+id].open,
 subject:v=>{subject=v},view:v=>{fieldViewRequest=v},old:v=>{old=v},foreign:v=>{foreign=v},disabled:v=>{disabled=v},pick:v=>{trailPick=v},busy:v=>{busy=v},settle:v=>{settle=v},hidden:v=>{document.hidden=v}};
`);
const f=()=>{const w=deepFreeze(fixture());const before=JSON.stringify(w);const ui=make({world:w,comparisonWaterCardLinks,gardenMemoryOptions,memoryTrailToken,compareGardenMemories});return {ui,w,unchanged:()=>assert.equal(JSON.stringify(w),before)}};
test('comparison exposes two source-specific links and jumps to the existing card then back',async()=>{const {ui,unchanged}=f();assert.match(ui.html(),/data-trail-pick="diary\/e2"/);assert.match(ui.html(),/data-trail-pick="diary\/e3"/);assert.doesNotMatch(ui.html(),/diary\/e5/);await ui.click('diary/e2');assert.equal(ui.focus(),'e2');assert.equal(ui.isOpen('e2'),true);assert.equal(ui.isOpen('e3'),false);assert.match(ui.returnHtml('e2'),/data-trail-return="e2"/);await ui.back('e2');assert.equal(ui.focus(),'comparison');unchanged()});
test('second paired water link opens the other existing native card',async()=>{const {ui,unchanged}=f();await ui.click('diary/e3');assert.equal(ui.focus(),'e3');await ui.back('e3');assert.equal(ui.focus(),'comparison');unchanged()});
for(const [label,change] of [['different individual',u=>u.subject('b2')],['new view',u=>u.view(2)],['old node',u=>u.old(true)],['foreign card',u=>u.foreign(true)],['disabled',u=>u.disabled(true)],['hidden',u=>u.hidden(true)]]){
 test('reject '+label,async()=>{const {ui,unchanged}=f();change(ui);await ui.click('diary/e2');assert.equal(ui.focus(),null);assert.equal(ui.isOpen('e2'),false);unchanged()});
}
test('nonselected actual record and forged ID cannot be used to jump',async()=>{const {ui,unchanged}=f();for(const id of ['e5','e7','e99','other']){await ui.click('diary/'+id);assert.equal(ui.focus(),null)}unchanged()});
test('view that changes during a pending ordinary poll rejects old button',async()=>{const {ui,unchanged}=f();ui.busy(true);ui.settle(async()=>{ui.view(2);return true});await ui.click('diary/e2');assert.equal(ui.focus(),null);unchanged()});
test('return guard rejects a removed card or replaced pick',async()=>{const {ui,w,unchanged}=f();await ui.click('diary/e2');ui.pick({world:w.worldId,id:'b1',view:1,a:'e1',b:'e3'});await ui.back('e2');assert.equal(ui.focus(),'e2');unchanged()});
test('archived paired water observation remains readable but no native outing added',async()=>{const {ui,w,unchanged}=f();ui.pick({world:w.worldId,id:'b1',view:1,a:'e2',b:'e7'});assert.match(ui.html(),/diary\/e7/);await ui.click('diary/e7');assert.equal(ui.focus(),'e7');assert.match(ui.returnHtml('e7'),/data-trail-return="e7"/);unchanged()});
