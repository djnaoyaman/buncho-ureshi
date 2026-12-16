import test from 'node:test';
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {createWorld,validateWorld} from '../src/engine.js';
import {renderFinchGarden} from '../src/encounter-ui.js';
import {createEncounterSystem,encounterSystem,getGardenEncounterAvailability} from '../src/encounters.js';
import {GARDEN_IDS} from '../src/data/gardens.js';
const NOW=Date.UTC(2026,10,18,9),token=w=>({worldId:w.worldId,revision:w.revision});
const scenes=['grass','water','branch','song','quiet'];
function observeMenu(w){
 const win=new Window();const before=JSON.stringify(w);
 win.document.body.innerHTML=renderFinchGarden(w,{now:NOW});
 const menu=win.document.querySelector('[data-garden-details=observe]');
 assert.ok(menu);const hint=menu.querySelector('[data-garden-encounter-notice]');
 const choices=[...menu.querySelectorAll('[data-garden-observe]')].map(button=>({id:button.dataset.gardenObserve,disabled:button.disabled}));
 assert.equal(win.document.querySelectorAll('[data-garden-encounter-notice]').length,1);
 assert.equal(JSON.stringify(w),before);
 const result={hint:hint.dataset.gardenEncounterNotice,text:hint.textContent,action:hint.querySelector('button')?.outerHTML||'',choices};
 win.happyDOM.close();return result;
}
test('every real garden gives exactly its existing local observation first, preserving the other four choices and save',()=>{
 for(const gardenId of GARDEN_IDS){
  const w=createWorld(NOW,123);
  assert.equal(encounterSystem.selectGarden(w,gardenId,token(w)).changed,true);validateWorld(w);
  const available=getGardenEncounterAvailability(w);assert.equal(available.reason,'ready',gardenId);
  const result=observeMenu(w);
  assert.equal(result.hint,'ready');assert.ok(result.text.trim().length);
  assert.deepEqual(result.choices.map(x=>x.id),[available.scene,...scenes.filter(x=>x!==available.scene)],gardenId);
  assert.ok(result.choices.every(x=>!x.disabled));
  assert.equal(result.action,'');
 }
});
test('an interrupted encounter keeps its active native guest and an at-home visitor is not promised a new meeting',()=>{
 const w=createWorld(NOW,123);
 encounterSystem.selectGarden(w,'komorebi',token(w));
 const entry=getGardenEncounterAvailability(w).bird,id=entry.id;
 assert.equal(encounterSystem.observeGarden(w,entry.gardenEvent.scene,token(w)).arrived,true);
 assert.equal(encounterSystem.open(w,id,token(w)).changed,true);
 validateWorld(w);
 const waiting=observeMenu(w);assert.equal(waiting.hint,'pending-here');
 assert.ok(waiting.choices.every(x=>x.disabled));assert.deepEqual(waiting.choices.map(x=>x.id),scenes);
 assert.match(waiting.action,new RegExp('data-encounter-open="'+id+'"'));
 for(const step of entry.steps)assert.equal(encounterSystem.act(w,w.encounters.active.instanceId,step.action,token(w)).changed,true);
 for(let i=0;i<12;i++)assert.equal(encounterSystem.pet(w,id,8,token(w)).changed,true);
 assert.equal(encounterSystem.inviteCage(w,id,token(w)).changed,true);validateWorld(w);
 const home=observeMenu(w);assert.equal(home.hint,'at-home');assert.ok(home.text.includes(entry.name));
 assert.match(home.action,/data-finch-go-home/);assert.deepEqual(home.choices.map(x=>x.id),scenes);
});
test('sheltering birds keep the existing way home and never advertise a discovery',async()=>{
 const {worldFor}=await import('./fixtures/garden-about-world.js');
 const w=worldFor('raptor-hostile','komorebi');validateWorld(w);
 const state=observeMenu(w);
 assert.equal(state.hint,'sheltering');
 assert.match(state.action,/data-finch-go-home/);
 assert.deepEqual(state.choices.map(x=>x.id),scenes);
});

test('a scoped encounter system without the native keeps the original bookmark and all five choices',()=>{
 const w=createWorld(NOW,123);encounterSystem.selectGarden(w,'komorebi',token(w));validateWorld(w);
 const before=JSON.stringify(w),win=new Window();
 win.document.body.innerHTML=renderFinchGarden(w,{now:NOW,system:createEncounterSystem([])});
 const menu=win.document.querySelector('[data-garden-details=observe]');
 assert.equal(menu.querySelector('.finch-bookmark-title').textContent,'庭のしおり');
 assert.equal(menu.querySelector('[data-garden-encounter-notice]'),null);
 assert.deepEqual([...menu.querySelectorAll('[data-garden-observe]')].map(b=>b.dataset.gardenObserve),scenes);
 assert.equal(JSON.stringify(w),before);win.happyDOM.close();
});
