import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,createBird,validateWorld,serializeWorld,parseSave,economyToken,rememberCompanionGarden,rememberCompanionWater} from '../src/engine.js';
import {encounterSystem as es} from '../src/encounters.js';
import {companionGardenObservation,companionWaterObservation} from '../src/garden-companion-memory.js';
import {memoryTrailToken as token,memoryTrailOutingProposal as trip} from '../src/garden-memory-trail.js';
import {GUEST_HOMES} from '../src/guest-friend-story-data.js';
import {guestToken,commitGuestChoice} from '../src/guest-journey.js';
const NOW=Date.UTC(2026,11,30,13);
const ok=r=>assert.equal(r.changed,true,JSON.stringify(r));
const roundtrip=w=>parseSave(serializeWorld(w));
function native(){
 const w=createWorld(NOW,1234),a=w.birds[0];
 const b=createBird(w,{name:'おもち',stage:'adult',home:'resident',color:'silver'});
 a.preference='探検';b.preference='静かな枝';
 for(const x of [a,b]){x.needs.food=85;x.needs.energy=85;x.action={kind:'rest',target:null,startedTick:w.tick};}
 ok(es.chooseCompanions(w,[a.id,b.id],economyToken(w)));ok(es.chooseAccompaniment(w,true,economyToken(w)));
 ok(es.selectGarden(w,'komorebi',economyToken(w)));
 const gl=rememberCompanionGarden(w,a.id,'listen',companionGardenObservation(w,{selectedBirdId:a.id}).key,economyToken(w));assert.ok(gl);
 ok(es.selectGarden(w,'mizukagami',economyToken(w)));
 const wa=rememberCompanionWater(w,[a.id,b.id],'ripple',companionWaterObservation(w,{selectedBirdId:a.id}).key,economyToken(w));assert.ok(wa);
 ok(es.leaveGarden(w,economyToken(w)));validateWorld(w);
 return {w:roundtrip(w),a:a.id,b:b.id,gl:gl.id,wa:wa.id};
}
const v=native();v.w.settings.careSound=false;v.w.settings.motion=false;validateWorld(v.w);console.log(JSON.stringify(v.w));console.error(v.w.birds.map(b=>[b.name,b.personality.caution]),v.gl,v.wa,v.w.revision)
