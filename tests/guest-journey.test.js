import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,validateWorld,economyToken,serializeWorld,parseSave} from '../src/engine.js';
import {encounterSystem} from '../src/encounters.js';
import {guestToken,commitGuestChoice,gardenGuestSheet,guestStay,gardenGuestCards} from '../src/guest-journey.js';
const now=Date.UTC(2026,11,30);
for(const [key,garden,cue,play] of [['finches','komugi','little-song','song-echo'],['cockatiel','kazaguruma','whistle','whistle-echo']]){
 for(const direct of [true,false])test('Meet in '+garden+(direct?' via friend card':' by exploring')+', revisit after reload',()=>{
   let w=createWorld(now,42);
   const ui={panel:direct?'friends':'outdoors',busy:false,view:4,now,selected:'b1',pendingReturn:false,crowPending:false};
   function choose(guestAction,extra={}){
     const t=guestToken(w,ui,{dataset:{guestKey:key,guestAction,...extra}});
     assert.equal(commitGuestChoice(w,t,{...ui,view:ui.view+1}),undefined);
     const r=commitGuestChoice(w,t,ui);assert.ok(r,guestAction);
     w=r.world;validateWorld(w);
     w=parseSave(serializeWorld(w));ui.view++;
     assert.equal(commitGuestChoice(w,t,ui),undefined);
   }
   if(!direct)encounterSystem.selectGarden(w,garden,economyToken(w));
   choose(direct?'meet':'approach',direct?{guestDestination:key}:{});
   ui.panel='outdoors';
   const sheet=()=>gardenGuestSheet(w,ui,()=>'',key);
   assert.ok(sheet().includes('data-guest-stage="new"'));
   choose('meet',{guestCue:cue});assert.ok(sheet().includes('data-guest-stage="met"'));
   choose('garden-play',{guestCue:cue,guestChoice:'watch'});
   assert.ok(sheet().includes('data-guest-action="garden-return"'));
   encounterSystem.leaveGarden(w,economyToken(w));ui.panel='friends';
   assert.ok(gardenGuestCards(w,'b1').includes('data-guest-action="visit"'));
   choose('visit',{guestDestination:key});ui.panel='friend-visit';
   assert.ok(guestStay(w,ui,()=>'').includes('data-guest-stage="arrived"'));
   choose('home-play',{guestPlay:play,guestChoice:'watch'});
   assert.ok(guestStay(w,ui,()=>'').includes('data-guest-stage="spent"'));
   choose('return');ui.panel='friends';
   choose('visit',{guestDestination:key});ui.panel='friend-visit';
   assert.equal(w.guestFriendships.active.visitNo,2);choose('return');
   assert.equal(w.guestFriendships.active,null);assert.equal(w.birds.length,1);
 });
}
