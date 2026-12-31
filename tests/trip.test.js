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
const propose=n=>trip(n.w,token(n.w),n.a,n.gl,n.wa,n.wa,n.b,NOW);
function enter(n,key){
 let ui={panel:'friends',selected:n.a,view:1,now:NOW,busy:false,crowPending:false,pendingReturn:false};
 let w=n.w;
 function act(action,extra={}){const r=commitGuestChoice(w,guestToken(w,ui,{dataset:{guestKey:key,guestAction:action,...extra}}),ui);assert.ok(r,key+'/'+action);w=roundtrip(r.world);ui.view++;}
 const h=GUEST_HOMES[key],cue=h.cues[0];
 act('meet',{guestDestination:key});ui.panel='outdoors';
 act('meet',{guestCue:cue.id});act('garden-play',{guestCue:cue.id,guestChoice:'watch'});
 ok(es.leaveGarden(w,economyToken(w)));w=roundtrip(w);ui.panel='friends';ui.view++;
 act('visit',{guestDestination:key});ui.panel='friend-visit';
 validateWorld(w);assert.equal(w.guestFriendships.active.key,key);
 return {n:{...n,w},leave:()=>{act('return');validateWorld(w);return {...n,w}}};
}
test('normal at home: native diary outing still possible',()=>{const n=native(),before=serializeWorld(n.w);assert.ok(propose(n));assert.equal(serializeWorld(n.w),before);});
for(const key of ['finches','cockatiel']){
 test(key+' active visit must reject separate diary outing and retain native save',()=>{const {n}=enter(native(),key),before=serializeWorld(n.w);assert.equal(n.w.field.place,'home');const p=propose(n);assert.equal(serializeWorld(n.w),before);assert.equal(p,null,JSON.stringify(p));});
 test(key+' return permits diary outing again',()=>{const n=enter(native(),key).leave(),before=serializeWorld(n.w);assert.equal(n.w.guestFriendships.active,null);assert.ok(propose(n));assert.equal(serializeWorld(n.w),before);});
}

