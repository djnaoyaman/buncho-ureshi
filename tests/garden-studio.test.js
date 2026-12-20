import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,validateWorld} from '../src/engine.js';
import {encounterSystem} from '../src/encounters.js';
import {startExpedition,chooseExpedition,completeExpedition,expeditionToken} from '../src/garden-expedition.js';
import {expeditionStudioSeed,renderExpeditionDiary} from '../src/garden-expedition-ui.js';
import {makeStudioTemplate,validateStudioState} from '../src/studio.js';

test('six completed discoveries become distinct editable compositions using the original friends and leave every world field unchanged',()=>{
 const patterns=new Set();
 for(const path of ['brook','grove','flower'])for(const approach of ['listen','look']){
  const w=createWorld(Date.UTC(2026,10,14,8));
  encounterSystem.selectGarden(w,'komorebi',expeditionToken(w));
  const actors=w.encounters.gardenFriends.regulars.slice(0,2);
  actors.forEach(r=>r.lastInteractionTick=w.tick);
  const ids=actors.map(r=>r.id),id='expedition-'+path;
  startExpedition(w,path,ids,expeditionToken(w));
  assert.equal(expeditionStudioSeed(w,id),null);
  chooseExpedition(w,approach,expeditionToken(w));
  assert.equal(expeditionStudioSeed(w,id),null);
  assert.doesNotMatch(renderExpeditionDiary(w),/data-game-expedition-art/);
  completeExpedition(w,expeditionToken(w));
  validateWorld(w);
  const before=structuredClone(w),seed=expeditionStudioSeed(w,id);
  assert.equal(seed.observation,path+':'+approach);
  assert.deepEqual(seed.birds,actors.map(b=>({id:b.id,name:b.name,color:b.appearance.color,stage:'adult'})));
  assert.match(renderExpeditionDiary(w),/data-game-expedition-art/);
  const art=makeStudioTemplate(2,seed);
  assert.equal(validateStudioState(art),true);
  assert.equal(art.title,seed.title);
  assert.deepEqual(art.items.filter(o=>o.kind==='bird').map(o=>[o.birdName,o.birdColor]),actors.map(b=>[b.name,b.appearance.color]));
  const motifs=art.items.filter(o=>!['bird','text'].includes(o.kind));
  assert.ok(motifs.length>=2);
  patterns.add(JSON.stringify(motifs.map(({id,...o})=>o)));
  assert.deepEqual(w,before);
  const legacy=structuredClone(w);delete legacy.expedition.entries[0].approach;
  validateWorld(legacy);
  assert.equal(expeditionStudioSeed(legacy,id),null);
  assert.doesNotMatch(renderExpeditionDiary(legacy),/data-game-expedition-art/);
  assert.equal(expeditionStudioSeed(w,'no-such-entry'),null);
 }
 assert.equal(patterns.size,6);
});
