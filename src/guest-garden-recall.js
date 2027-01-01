// Read-only F3 garden-diary projections. No new save fields, event ids, clock,
// RNG or reward operations. The host must authenticate actual DOM receipts
// and use its existing one-writer guest journey transaction for native travel.
import {GUEST_HOMES,GUEST_HOUSE_KEYS,GUEST_BIRDS,GUEST_GARDEN_CHOICES} from './guest-friend-story-data.js';
import {validateGuestFriendships,guestGardenProjection} from './guest-friend-story.js';
import {allBirds} from './world-birds.js';
import {isAlive,lifeStatus} from './life-care.js';

const int=n=>Number.isSafeInteger(n)&&n>=0;
const selectionMode=m=>m==='same'||m==='other';
const signal=Object.freeze({
  'little-song':'きびが ちいさな 歌で むかえたよ。',
  'swaying-stalks':'あわが 麦のほの ほうを むいたよ。',
  whistle:'エドが 口ぶえを ふいて むかえたよ。',
  windmill:'エドが 風車の ほうを むいたよ。'
});
function keyFor(key,residentId,m){
  // Include every distinguishing field; no fabricated journal ID or name key.
  return ['f3g',key,residentId,m.gardenVisit,m.tick,m.cueId,m.speakerId,m.choice].join(':');
}
function validState(w){
  if(!w||!Object.hasOwn(w,'guestFriendships'))return null;
  try{return validateGuestFriendships(w.guestFriendships,w);}catch{return null;}
}

// Only the most recent actual committed garden activity per household/resident;
// do not backfill a missing mark or transform the existing HOME diary projection.
export function guestGardenDiaryRows(w,residentId=null){
  const s=validState(w);if(!s)return [];
  return rowsFromState(w,s,residentId);
}
function rowsFromState(w,s,residentId){
  const roster=residentId===null?new Map(allBirds(w).map(b=>[b.id,b])):
    new Map(allBirds(w).filter(b=>b.id===residentId).map(b=>[b.id,b]));
  if(residentId!==null&&!roster.has(residentId))return [];
  const rows=[];
  for(const householdId of GUEST_HOUSE_KEYS){
    const h=GUEST_HOMES[householdId];
    for(const book of s.homes[householdId]){
      if(residentId!==null&&residentId!==book.birdId)continue;
      const m=book.lastGarden;
      if(!m)continue;
      const cue=h.cues.find(c=>c.id===m.cueId);
      rows.push({sourceKey:keyFor(householdId,book.birdId,m),worldId:w.worldId,householdId,
        gardenId:h.gardenId,gardenLabel:h.spot,residentId:book.birdId,
        residentName:roster.get(book.birdId).name,residentNumber:book.birdId.slice(1),
        guestIds:[...h.hostIds],speakerId:m.speakerId,speakerName:GUEST_BIRDS[m.speakerId].name,
        speakerSpeciesId:GUEST_BIRDS[m.speakerId].speciesId,cueId:cue.id,cueLabel:cue.label,
        choice:m.choice,choiceLabel:GUEST_GARDEN_CHOICES.find(c=>c.id===m.choice).label,
        gardenVisit:m.gardenVisit,tick:m.tick});
    }
  }
  return rows.sort((a,b)=>b.tick-a.tick||Number(a.residentNumber)-Number(b.residentNumber)||
    GUEST_HOUSE_KEYS.indexOf(a.householdId)-GUEST_HOUSE_KEYS.indexOf(b.householdId));
}
function safeDiary(w,s,ui,id){
  // Guard matched against native guest eligibility. The actual destination must
  // ALSO pass guestGardenProjection after selecting the garden on a cloned world.
  if(!ui||ui.panel!=='diary'||ui.busy!==false||ui.pendingReturn!==false||ui.crowPending!==false||
    !int(ui.view)||!int(ui.now)||!int(w.revision)||w.paused!==false||s.active!==null||s.seq===Number.MAX_SAFE_INTEGER||
    w.field.place!=='home'||w.field.hostId!==null||w.encounters.garden.open!==false||
    w.encounters.raptor.active!==null||w.encounters.active!==null||w.encounters.queue.length)return false;
  // Diary focus is verified host view state, not a button's data attribute.
  // A general diary may launch only the currently selected resident.
  if((ui.diaryBird??ui.selected)!==id)return false;
  const b=w.birds.find(bird=>bird.id===id),life=lifeStatus(w,b);
  const f=w.encounters.gardenFriends;
  return !!b&&b.home==='resident'&&['juvenile','adult'].includes(b.stage)&&!!life&&isAlive(w,b)&&
    !life.condition&&b.needs.food>=40&&b.needs.energy>=40&&b.action.kind!=='nest'&&
    (!f.accompany||f.companions.length<4||f.companions.includes(id));
}
export function guestGardenRecallToken(w,ui,sourceKey,mode){
  if(!selectionMode(mode)||typeof sourceKey!=='string')return null;
  const s=validState(w);if(!s)return null;
  const owner=ui?.diaryBird??ui?.selected;
  if(typeof owner!=='string'||!safeDiary(w,s,ui,owner))return null;
  const row=rowsFromState(w,s,owner).find(r=>r.sourceKey===sourceKey);
  if(!row)return null;
  // A native encounter parked in this destination resurfaces on selectGarden.
  // Keep the historical record readable, but do not promise an unusable recall.
  const parked=w.encounters.gardenSessions?.find(session=>session.gardenId===row.gardenId);
  if(parked&&(parked.active!==null||parked.queue.length))return null;
  const visit=w.encounters.garden.visits[row.gardenId];
  if(!int(visit)||visit>=1000000)return null;
  return {action:'garden-recall',worldId:w.worldId,revision:w.revision,seq:s.seq,view:ui.view,
    sourceKey,mode,decisionKey:sourceKey+':'+mode,residentId:row.residentId,householdId:row.householdId,gardenId:row.gardenId,
    cueId:row.cueId,gardenVisit:visit};
}
export function guestGardenRecallPlan(w,ui,t){
  if(!t)return null;
  const fresh=guestGardenRecallToken(w,ui,t.sourceKey,t.mode);
  if(!fresh||Object.keys(t).length!==Object.keys(fresh).length||
    Object.keys(fresh).some(k=>!Object.hasOwn(t,k)||t[k]!==fresh[k]))return null;
  const h=GUEST_HOMES[fresh.householdId];
  const offer=t.mode==='same'?h.cues.find(c=>c.id===fresh.cueId):h.cues.find(c=>c.id!==fresh.cueId);
  if(!offer)return null;
  return {...fresh,offerCueId:offer.id,offerPlayId:offer.playId,offerSpeakerId:offer.speakerId,
    expectedGardenVisit:fresh.gardenVisit+1};
}
// After native travel, host can hold this result TEMPORARILY. Pass the committed
// world's exact new revision and current view; no persistence. On supersession,
// leave to ordinary native guest projection. This is an autonomous cue only:
// no resident action, reply, spent presentation or new friendship event.
export function guestGardenRecallOffer(w,ui,plan){
  const s=validState(w);if(!s||s.seq===Number.MAX_SAFE_INTEGER||!plan||!ui||!selectionMode(plan.mode)||w.worldId!==plan.worldId||
    !int(plan.revision)||!int(plan.view)||!int(plan.arrivedRevision)||!int(plan.arrivedView)||
    plan.decisionKey!==plan.sourceKey+':'+plan.mode||
    plan.arrivedRevision!==(plan.revision===Number.MAX_SAFE_INTEGER?0:plan.revision+1)||
    w.revision!==plan.arrivedRevision||plan.arrivedView!==plan.view+1||ui.view!==plan.arrivedView||
    s.seq!==plan.seq||typeof plan.residentId!=='string'||ui.selected!==plan.residentId||
    w.encounters.garden.visits[plan.gardenId]!==plan.expectedGardenVisit||
    plan.expectedGardenVisit!==plan.gardenVisit+1)return null;
  const row=rowsFromState(w,s,plan.residentId).find(r=>r.sourceKey===plan.sourceKey);
  if(!row||row.householdId!==plan.householdId||row.gardenId!==plan.gardenId||row.cueId!==plan.cueId)return null;
  const view=guestGardenProjection(w,s,row.householdId,ui);
  if(!view||view.stage!=='invited'||view.previous.gardenVisit===plan.expectedGardenVisit)return null;
  const h=GUEST_HOMES[row.householdId],cue=h.cues.find(c=>plan.mode==='same'?c.id===row.cueId:c.id!==row.cueId);
  if(!cue||cue.id!==plan.offerCueId||cue.playId!==plan.offerPlayId||cue.speakerId!==plan.offerSpeakerId)return null;
  return {cueId:cue.id,playId:cue.playId,speakerId:cue.speakerId,prompt:signal[cue.id],mode:plan.mode,
    sourceKey:row.sourceKey};
}
