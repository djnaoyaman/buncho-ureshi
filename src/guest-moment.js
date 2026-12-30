// Isolated director adapter. Only show a reaction for a committed, validated choice.
// Refuse client-supplied play/speaker/companion data and never write to the game.
import {guestGardenProjection,guestVisitProjection,guestMemoryCandidate} from './guest-friend-story.js';
import {GUEST_HOMES} from './guest-friend-story-data.js';
import {guestTopicReaction} from './guest-topic-reaction.js';
import {guestSprite} from './friend-sprites.js';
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
 const response=guestTopicReaction({household:key,scene:context,guest:bird,
  gardenId:context==='garden'?h.gardenId:null,invited:context==='visit'},playId,mark.choice,available);
 if(!response||response.speakerId!==mark.speakerId)return null;
 return {key,context,playId,choice:mark.choice,speakerId:mark.speakerId,actors:response.actors,
   cue:response.cue,observation:response.observation,residentLine:response.residentLine};
}
