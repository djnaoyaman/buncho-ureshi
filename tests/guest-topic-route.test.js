import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,parseSave,serializeWorld,economyToken} from '../src/engine.js';
import {encounterSystem} from '../src/encounters.js';
import {guestToken,commitGuestChoice,gardenGuestSheet,guestStay} from '../src/guest-journey.js';
import {guestMoment} from '../src/guest-moment.js';
import {GUEST_HOMES} from '../src/guest-friend-story-data.js';

const now=Date.UTC(2026,11,31);
const kinds={'song-echo':'song','whistle-echo':'call','windmill-observation':'windmill','stalk-observation':'wheat'};
for(const [key,h] of Object.entries(GUEST_HOMES))for(const cue of h.cues){
 test(key+' '+cue.id+': invitation, two choices, memory and next visit stay on topic',()=>{
  const play=h.plays.find(p=>p.id===cue.playId);
  const ui={panel:'friends',selected:'b1',view:1,now,busy:false,pendingReturn:false,crowPending:false};
  let w=createWorld(now,42);
  w.settings.motion=false;w.settings.careSound=false;
  function act(guestAction,extra={}){
   const t=guestToken(w,ui,{dataset:{guestKey:key,guestAction,...extra}});
   const r=commitGuestChoice(w,t,ui);assert.ok(r,guestAction);
   w=parseSave(serializeWorld(r.world));ui.view++;
  }
  const render=()=>guestStay(w,ui,()=>'');
  act('meet',{guestDestination:key});ui.panel='outdoors';act('meet',{guestCue:cue.id});
  const garden=gardenGuestSheet(w,ui,()=>'',key);
  assert.doesNotMatch(garden,/トントン/);
  if(cue.id==='little-song')assert.ok(garden.includes(play.together));
  act('garden-play',{guestCue:cue.id,guestChoice:'play'});
  const first=guestMoment(w,w.guestFriendships,key,ui,'garden');
  assert.equal(first.cue.kind,kinds[play.id]);assert.equal(first.speakerId,play.speakerId);
  assert.ok(encounterSystem.leaveGarden(w,economyToken(w)).changed);
  const invited=serializeWorld(w),welcomes=new Set();
  for(const choice of ['watch','together']){
   w=parseSave(invited);ui.panel='friends';
   act('visit',{guestDestination:key});ui.panel='friend-visit';
   const initial=render();
   assert.ok(initial.includes('>'+play[choice]+'</button>'));assert.doesNotMatch(initial,/トントン/);
   act('home-play',{guestPlay:play.id,guestChoice:choice});
   const answer=guestMoment(w,w.guestFriendships,key,ui,'visit');
   assert.equal(answer.cue.kind,kinds[play.id]);assert.equal(answer.choice,choice);
   assert.doesNotMatch(render(),/風の 強い 日に|トントン/);
   act('return');ui.panel='friends';
   const memory=guestMoment(w,w.guestFriendships,key,ui,'memory');
   assert.equal(memory.title,play[choice]);assert.equal(memory.speakerId,play.speakerId);
   act('visit',{guestDestination:key});ui.panel='friend-visit';
   const before=serializeWorld(w),again=render();
   assert.equal(serializeWorld(w),before);
   assert.equal((again.match(/data-guest-action="home-play"/g)||[]).length,4);
   assert.ok(again.includes('data-guest-action="return"'));
   welcomes.add(again.replace(/<[^>]+>/g,''));
   act('return');assert.equal(w.guestFriendships.active,null);
   const last=w.guestFriendships.homes[key][0].lastVisit;
   assert.equal(last.visitNo,1);assert.equal(last.choice,choice);
  }
  assert.equal(welcomes.size,2);
 });
}
