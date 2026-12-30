import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,parseSave,serializeWorld,economyToken} from '../src/engine.js';
import {encounterSystem} from '../src/encounters.js';
import {guestToken,commitGuestChoice,gardenGuestSheet,guestStay} from '../src/guest-journey.js';
import {guestMoment} from '../src/guest-moment.js';
import {GUEST_HOMES} from '../src/guest-friend-story-data.js';
import {gameBirdSvg} from '../src/game.js';
const now=Date.UTC(2026,11,31);
const expected={
 'song-echo':{cue:'little-song',kind:'song',watch:'そばで 歌を きく'},
 'stalk-observation':{cue:'swaying-stalks',kind:'wheat',watch:'いっしょに ゆれを ながめる'},
 'whistle-echo':{cue:'whistle',kind:'call',watch:'そばで 口ぶえを きく'},
 'windmill-observation':{cue:'windmill',kind:'windmill',watch:'ゆっくり 風車を ながめる'}
};
const profiles={
 quiet:['静かな枝',{caution:90,curiosity:40,sociability:35}],
 social:['おしゃべり',{caution:20,curiosity:45,sociability:85}],
 curious:['探検',{caution:18,curiosity:85,sociability:40}],
 calm:['水浴び',{caution:25,curiosity:35,sociability:32}]
};
const clone=w=>parseSave(serializeWorld(w));
const scope=(key,profile)=>{
 const ui={panel:'friends',selected:'b1',view:1,now,busy:false,pendingReturn:false,crowPending:false};
 let w=createWorld(now,42);
 [w.birds[0].preference,w.birds[0].personality]=structuredClone(profiles[profile]);
 w.settings.motion=false;w.settings.careSound=false;
 return {ui,get w(){return w},set w(v){w=clone(v)},act(guestAction,extra={}){
  const t=guestToken(w,ui,{dataset:{guestKey:key,guestAction,...extra}});
  const r=commitGuestChoice(w,t,ui);assert.ok(r,guestAction);
  w=clone(r.world);ui.view++;
 }};
};
const cueArt=html=>{
 const mark=html.match(/<svg viewBox="0 0 48 72"[^>]*>(.*?)<\/svg>/s);
 assert.ok(mark);return mark[1];
};
const residentHTML=(html)=>html.match(/<span class="game-sprite"[^>]*data-pose="([^"]+)"[^>]*>/)?.[1];
for(const [key,h] of Object.entries(GUEST_HOMES))for(const p of h.plays)for(const profile of Object.keys(profiles)){
 test(key+' '+p.id+' '+profile+' visible quiet/watch/play choices and next visit',()=>{
  const spec=expected[p.id],s=scope(key,profile),{ui}=s;
  const renderGarden=()=>gardenGuestSheet(s.w,ui,gameBirdSvg,key);
  const renderVisit=()=>guestStay(s.w,ui,gameBirdSvg);
  s.act('meet',{guestDestination:key});ui.panel='outdoors';
  s.act('meet',{guestCue:spec.cue});
  assert.ok(renderGarden().includes('>'+spec.watch+'</button>'),'garden topic-specific watch label');
  const before=s.w, profilesRendered=[],gardenSigns=[];
  for(const choice of ['watch','chat','play']){
   s.w=before; s.act('garden-play',{guestCue:spec.cue,guestChoice:choice});
   const saved=serializeWorld(s.w),m=guestMoment(s.w,s.w.guestFriendships,key,ui,'garden'),a=m.actors.find(a=>a.role==='resident'),html=renderGarden();
   assert.equal(m.cue.kind,spec.kind);
   assert.equal(residentHTML(html),a.pose,'renderer and DTO pose agree');
   assert.equal(serializeWorld(s.w),saved);
   if(profile==='quiet'){assert.equal(a.pose,key==='finches'?'left':'right');assert.equal(a.gesture,'look-from-here')}
   else if(choice==='watch')assert.equal(a.pose,['song','call'].includes(spec.kind)?'rest':key==='finches'?'left':'right','watch posture matches listening or looking');
   else assert.notEqual(a.pose,'rest');
   if(choice!=='chat')gardenSigns.push(cueArt(html));
   profilesRendered.push([a.foot.x,a.pose]);
  }
  assert.notEqual(gardenSigns[0],gardenSigns[1],'watch and play have distinct silent cues');
  if(profile==='quiet')assert.equal(new Set(profilesRendered.map(JSON.stringify)).size,1);
  else assert.equal(new Set(profilesRendered.map(JSON.stringify)).size,3,'chat/play/watch can be told apart without readback');
  assert.ok(encounterSystem.leaveGarden(s.w,economyToken(s.w)).changed);
  ui.panel='friends'; const invited=s.w;
  const welcome=[],homeSigns=[];
  for(const choice of ['watch','together']){
   s.w=invited;s.act('visit',{guestDestination:key});ui.panel='friend-visit';
   assert.ok(renderVisit().includes('>'+p[choice]+'</button>'));
   s.act('home-play',{guestPlay:p.id,guestChoice:choice});
   const saved=serializeWorld(s.w),m=guestMoment(s.w,s.w.guestFriendships,key,ui,'visit'),a=m.actors.find(a=>a.role==='resident');
   homeSigns.push(cueArt(renderVisit()));
   assert.equal(m.cue.kind,spec.kind);assert.equal(residentHTML(renderVisit()),a.pose);
   assert.equal(serializeWorld(s.w),saved);
   if(profile==='quiet')assert.equal(a.gesture,'look-from-here');
   else assert.equal(a.pose,choice==='watch'&&['song','call'].includes(spec.kind)?'rest':key==='finches'?'left':'right');
   s.act('return');ui.panel='friends';s.act('visit',{guestDestination:key});ui.panel='friend-visit';
   welcome.push(renderVisit());s.act('return');ui.panel='friends';
  }
  assert.deepEqual(homeSigns,gardenSigns,'repeat the chosen visual cue at home');
  assert.notEqual(welcome[0],welcome[1]); 
 });
}

import {gardenById} from '../src/data/gardens.js';
import {guestVisitDiaryProjection} from '../src/guest-visit-diary.js';
for(const [key,h] of Object.entries(GUEST_HOMES))for(const first of h.cues){
 test(key+' can follow the other friend or topic after '+first.id+' without replacing the invitation or diary',()=>{
  const s=scope(key,'quiet'),{ui}=s;
  const scene=()=>gardenGuestSheet(s.w,ui,gameBirdSvg,key);
  s.act('meet',{guestDestination:key});ui.panel='outdoors';
  s.act('meet',{guestCue:first.id});
  assert.ok(scene().includes(gardenById(h.gardenId).name));
  assert.equal(scene().match(/data-guest-action="garden-play"/g).length,3);
  s.act('garden-play',{guestCue:first.id,guestChoice:'play'});
  assert.ok(encounterSystem.leaveGarden(s.w,economyToken(s.w)).changed);
  ui.panel='friends';s.act('visit',{guestDestination:key});ui.panel='friend-visit';
  s.act('home-play',{guestPlay:first.playId,guestChoice:'together'});s.act('return');
  const book=()=>s.w.guestFriendships.homes[key][0],old=structuredClone(book()), diary=guestVisitDiaryProjection(s.w);
  assert.equal(diary.length,1);
  for(const target of [h.cues.find(c=>c.id!==first.id),first]){
   assert.ok(encounterSystem.enterGarden(s.w,economyToken(s.w),'b1').changed);
   if(s.w.encounters.garden.id!==h.gardenId)assert.ok(encounterSystem.selectGarden(s.w,h.gardenId,economyToken(s.w)).changed);
   ui.panel='outdoors';s.act('approach');
   assert.ok(scene().includes('data-guest-cue="'+target.id+'" data-guest-choice="watch"'));
   assert.equal(scene().match(/data-guest-action="garden-play"/g).length,4);
   s.act('garden-play',{guestCue:target.id,guestChoice:'watch'});
   assert.equal(book().lastGarden.speakerId,target.speakerId);
   assert.equal(guestMoment(s.w,s.w.guestFriendships,key,ui,'garden').playId,target.playId);
   assert.deepEqual(book().invitation,old.invitation);
   assert.deepEqual(book().meeting,old.meeting);
   assert.deepEqual(book().lastVisit,old.lastVisit);
   assert.deepEqual(guestVisitDiaryProjection(s.w),diary);
   assert.ok(scene().includes('また'));
   assert.ok(encounterSystem.leaveGarden(s.w,economyToken(s.w)).changed);
  }
 });
}
