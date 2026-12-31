import {createWorld,createBird,validateWorld,serializeWorld,parseSave,economyToken,rememberCompanionGarden,rememberCompanionWater} from './src/engine.js';
import {encounterSystem as es} from './src/encounters.js';
import {companionGardenObservation,companionWaterObservation} from './src/garden-companion-memory.js';
import {makeStudioTemplate,validateStudioState} from './src/studio.js';
import {memoryTrailToken} from './src/garden-memory-trail.js';
import {preparePairWaterCard} from './src/garden-pair-water-card.js';
import assert from 'node:assert/strict';
export function makeRoundtripFixture({archive=false,old=false,twoWater=false}={}){
 const w=createWorld(Date.UTC(2026,11,31,4),1234),a=w.birds[0];
 // Keep exact native IDs. A same-name second native resident is legal.
 const b=createBird(w,{name:a.name,stage:'adult',home:'resident',color:'silver'});
 a.preference='探検';b.preference='静かな枝';
 for(const bird of [a,b]){bird.needs.food=85;bird.needs.energy=85;bird.action={kind:'rest',target:null,startedTick:w.tick};}
 const change=r=>assert.equal(r.changed,true,JSON.stringify(r));
 change(es.chooseCompanions(w,[a.id,b.id],economyToken(w)));
 change(es.chooseAccompaniment(w,true,economyToken(w)));
 change(es.selectGarden(w,'komorebi',economyToken(w)));
 const gl=rememberCompanionGarden(w,a.id,'listen',companionGardenObservation(w,{selectedBirdId:a.id}).key,economyToken(w));assert.ok(gl);
 change(es.selectGarden(w,'mizukagami',economyToken(w)));
 const wa=rememberCompanionWater(w,[a.id,b.id],'ripple',companionWaterObservation(w,{selectedBirdId:a.id}).key,economyToken(w));assert.ok(wa);
 let other=null;
 if(twoWater){
  other=rememberCompanionWater(w,[a.id,b.id],'mirror',companionWaterObservation(w,{selectedBirdId:a.id}).key,economyToken(w));assert.ok(other);assert.notEqual(other.id,wa.id);
 }
 change(es.leaveGarden(w,economyToken(w)));
 if(archive){b.home='departed';w.birds=w.birds.filter(x=>x.id!==b.id);w.archive.push(b);}
 w.paused=true;w.settings.motion=false;validateWorld(w);
 const world=parseSave(serializeWorld(w));
 const state=makeStudioTemplate(1);state.title='わたしの 前の作品';assert.ok(validateStudioState(state,[]));
 const raw=JSON.stringify(state);
 const selection={...memoryTrailToken(world),subjectId:a.id,eventId:wa.id,focus:'water'};
 assert.ok(preparePairWaterCard(world,selection,[]));
 const disk=structuredClone(world);if(old){disk.version=25;delete disk.guestFriendships;parseSave(JSON.stringify(disk));}
 return {world,disk,gl:gl.id,wa:wa.id,subject:a.id,peer:b.id,raw,other:other?.id??null};
}
