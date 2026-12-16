import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,validateWorld,serializeWorld,parseSave} from '../src/engine.js';
import {encounterSystem as garden} from '../src/encounters.js';
import {leafEventStatus} from '../src/garden-leaf-event.js';
import {GARDEN_IDS} from '../src/data/gardens.js';
import {renderEncounterScene,renderFinchGarden} from '../src/encounter-ui.js';

const start=Date.UTC(2026,11,15,7);
const token=w=>({worldId:w.worldId,revision:w.revision});

test('A first outing can always start the leaf story at every minute of the day',()=>{
 for(let i=0;i<1440;i++){
  const w=createWorld(start+i*60000),seed=w.seed;
  assert.ok(garden.enterGarden(w,token(w)).changed);
  const s=leafEventStatus(w);
  assert.ok(s.available,'minute '+i);
  assert.notEqual(s.source.id,s.recipient.id);
  assert.equal(w.seed,seed);
  if(i%90===0){
   validateWorld(w);
   const saved=parseSave(serializeWorld(w));
   assert.deepEqual(saved.encounters.gardenFriends.visits,w.encounters.gardenFriends.visits);
  }
 }
});

test('Each garden starts unmarked and the encounter shows the markings before the bird is registered',()=>{
 for(const id of GARDEN_IDS){
  const w=createWorld(start);
  garden.selectGarden(w,id,token(w));
  assert.doesNotMatch(renderFinchGarden(w),/data-garden-observe="[^"]+" aria-pressed="true"/);
  const bird=garden.catalog.find(e=>e.gardenEvent.gardenIds.includes(id));
  assert.ok(garden.observeGarden(w,bird.gardenEvent.scene,token(w)).arrived,id);
  assert.ok(garden.open(w,w.encounters.queue[0],token(w)).changed);
  const before=serializeWorld(w),art=renderEncounterScene(w);
  assert.match(art,/finch-study/);assert.doesNotMatch(art,/is-silhouette/);
  assert.equal(serializeWorld(w),before);assert.equal(w.encounters.discoveries.length,0);
 }
});
