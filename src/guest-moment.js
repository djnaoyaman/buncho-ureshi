// Isolated director adapter. Only show a reaction for a committed, validated choice.
// Refuse client-supplied play/speaker/companion data and never write to the game.
import {guestGardenProjection,guestVisitProjection,guestMemoryCandidate} from './guest-friend-story.js';
import {GUEST_HOMES} from './guest-friend-story-data.js';
import {guestFriendReaction} from './guest-friend-reaction.js';
import {guestSprite} from './friend-sprites.js';
const gestures={
 kibi:{tap:'tap',look:'idle',settle:'listen'},
 awa:{sway:'watch',look:'idle',listen:'calm'},
 'edo-cockatiel':{whistle:'front',windmill:'side',settle:'side'}
};
const stories={
 'song-echo':['kibi-tap','きびの うたが とまると、あわが ちょこんと くびを かしげた。','きびが うたの さいごを 短く くりかえした。あわも きいている。'],
 'stalk-observation':['awa-sway','ほが ゆれると、あわと きびの かおも ならんで ゆれた。','あわが ほの さきを みた。きびも 同じ ほを みつけた。'],
 'whistle-echo':['edo-whistle','エドの くちぶえの あと、かんうが すっと たった。','エドが くちぶえで おへんじ。かんうが ぴんと たった。'],
 'windmill-observation':['edo-windmill','風が やんだ。エドは とまった はねを じっと みている。','エドが かざぐるまの ほうへ くびを かしげた。']
};
export function guestMoment(w,s,key,ui,context,available){
 if(typeof key!=='string'||!Object.hasOwn(GUEST_HOMES,key)||!ui)return null;
 const id=ui.selected,h=GUEST_HOMES[key];
 const bird=w.birds.find(b=>b.id===id);
 if(!bird)return null;
 let mark,playId;
 if(context==='garden'){
  const g=guestGardenProjection(w,s,key,ui);
  mark=g?.previous;
  if(!mark||mark.gardenVisit!==w.encounters.garden.visits[h.gardenId])return null;
  playId=h.cues.find(c=>c.id===mark.cueId)?.playId;
 }else if(context==='visit'){
  const v=guestVisitProjection(w,s,ui);
  if(v?.status!=='spent'||v.key!==key)return null;
  mark=v.current;playId=mark.playId;
 }else if(context==='memory'){
  const m=guestMemoryCandidate(w,s,key,id);
  if(!m)return null;
  // A memory cannot invent the visitor's past temperament or a present-tense reply.
  const play=h.plays.find(p=>p.id===m.playId);
  return {key,context,playId:m.playId,choice:m.choice,speakerId:m.speakerId,
    title:play[m.choice],memoryKey:m.memoryKey,
    portraits:h.hostIds.map(i=>guestSprite(i,null,{context,available}))};
 }else return null;
 const [action,watch,chat]=stories[playId];
 const response=guestFriendReaction({household:key,scene:context,guest:bird,
  gardenId:context==='garden'?h.gardenId:null,invited:context==='visit'},action);
 if(!response)return null;
 const quiet=mark.choice==='watch',talk=mark.choice==='chat';
 // B's general "watch" always watches grain or windmill. Keep the selected song/whistle instead.
 if(quiet||talk){
  response.observation=quiet?watch:chat;
  const self=response.actors.at(-1);
  if(self.gesture!=='look-from-here'){
   self.gesture=quiet?'observe':'reply';
   self.foot.y=quiet?166:152;
   self.foot.x=key==='finches'?305:58;
   response.residentLine=quiet?'は、そばで じっと みていたよ。':'は、小さく「ピッ」と ごあいさつ。';
  }
  if(playId==='song-echo'){
   const k=response.actors.find(a=>a.id==='kibi');
   k.gesture='settle';k.assetIntent='kibi:settle';
   response.cue={kind:'song',x:216,y:106,label:'きびの うた'};
  }
 }
 const actors=response.actors.map(a=>a.role==='resident'?a:
  {...a,sprite:guestSprite(a.id,gestures[a.id][a.gesture],{context,available})});
 return {key,context,playId,choice:mark.choice,speakerId:mark.speakerId,actors,
   cue:response.cue,observation:response.observation,residentLine:response.residentLine};
}
