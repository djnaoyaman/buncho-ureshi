// F3-01 C: detached pure state/DTO module. Existing world remains byte-identical.
// Host owns persistence, migration, route, rendering, storage transactions and return.
import {allBirds} from './world-birds.js';
import {isAlive,lifeStatus} from './life-care.js';
import {crowScene} from './garden-crows.js';
import {GUEST_HOMES,GUEST_HOUSE_KEYS,GUEST_GARDEN_CHOICES,GUEST_HOME_CHOICES,guestHome} from './guest-friend-story-data.js';

const MAX=Number.MAX_SAFE_INTEGER, LIMIT=100000;
const int=(n,min=0,max=MAX)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const shape=(v,keys)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&
  [Object.prototype,null].includes(Object.getPrototypeOf(v))&&
  Reflect.ownKeys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k)&&Object.hasOwn(Object.getOwnPropertyDescriptor(v,k),'value'));
const birdId=id=>typeof id==='string'&&/^b[1-9][0-9]*$/.test(id)&&int(Number(id.slice(1)),1);
const cueFor=(h,id)=>h.cues.find(c=>c.id===id);
const playFor=(h,id)=>h.plays.find(p=>p.id===id);
const choiceIds=GUEST_GARDEN_CHOICES.map(c=>c.id);
const copy=v=>structuredClone(v);
const bookmark=(state,key,id)=>state.homes[key].find(b=>b.birdId===id)??null;
const known=(world,id)=>birdId(id)&&allBirds(world).some(b=>b.id===id);
const oneCompanion=(ids,actor)=>Array.isArray(ids)&&ids.length===1&&ids[0]===actor;
const eligible=(world,id)=>{
  if(!birdId(id))return false;
  const b=world.birds.find(x=>x.id===id),life=lifeStatus(world,b);
  return !!b&&b.home==='resident'&&['juvenile','adult'].includes(b.stage)&&!!life&&isAlive(world,b)&&
    !life.condition&&b.needs.food>=40&&b.needs.energy>=40&&b.action.kind!=='nest';
};
const homeLocation=world=>world.field.place==='home'&&world.field.hostId===null&&!world.encounters.garden.open;
const openGardenLocation=(world,h,id)=>world.field.place==='home'&&world.field.hostId===null&&
  world.encounters.garden.open===true&&world.encounters.garden.id===h.gardenId&&
  int(world.encounters.garden.visits[h.gardenId],1,1000000)&&world.encounters.gardenFriends.attendees.includes(id);
const unblocked=world=>world.paused===false&&world.encounters.raptor.active===null&&
  world.encounters.active===null&&world.encounters.queue.length===0;
const safeUI=ui=>ui.busy===false&&ui.pendingReturn===false&&ui.crowPending===false;
const gardenSafe=(world,h,id,ui)=>{
  if(!safeUI(ui)||ui.panel!=='outdoors'||!unblocked(world)||!eligible(world,id)||!openGardenLocation(world,h,id)||
     !int(ui.now,0,8640000000000000))return false;
  const crow=crowScene(world,ui.now);
  return !crow||(!crow.retreat&&crow.phase!=='visiting');
};
const homeSafe=(world,id,ui,panel)=>safeUI(ui)&&ui.panel===panel&&homeLocation(world)&&
  unblocked(world)&&eligible(world,id);

/** Host initializes this only for a validated old save with no namespace.
 * Old v26 world is NOT changed by this function. */
export function initialGuestFriendships(world){
  if(typeof world?.worldId!=='string'||!world.worldId.length)throw new TypeError('worldId required');
  return {version:1,worldId:world.worldId,seq:0,homes:{finches:[],cockatiel:[]},active:null};
}
function validGardenMark(mark,h,owner,w,meeting=false){
  const fields=['cueId','speakerId','companionIds','gardenVisit','tick',...(meeting?[]:['choice'])];
  if(!shape(mark,fields))return false;
  const cue=cueFor(h,mark.cueId);
  return !!cue&&mark.speakerId===cue.speakerId&&oneCompanion(mark.companionIds,owner)&&
    int(mark.gardenVisit,1,w.encounters.garden.visits[h.gardenId])&&int(mark.tick,0,w.tick)&&
    (meeting||choiceIds.includes(mark.choice));
}
function validHomeMark(mark,h,b,w){
  if(!shape(mark,['visitNo','speakerId','companionIds','playId','choice','tick']))return false;
  const play=playFor(h,mark.playId);
  return !!play&&mark.speakerId===play.speakerId&&oneCompanion(mark.companionIds,b.birdId)&&
    int(mark.visitNo,1,b.visitCount)&&GUEST_HOME_CHOICES.includes(mark.choice)&&int(mark.tick,b.invitation.tick,w.tick);
}
/** Throws on malformed or cross-world state. Never silently resets it. 
 * Validate only alongside the authoritative world already checked by its engine.
 * Historic references can be archived/dead, but must still resolve by immutable ID. */
export function validateGuestFriendships(s,w){
  const fail=()=>{throw new TypeError('異種のお友だちの記録が不正です。');};
  if(!shape(s,['version','worldId','seq','homes','active'])||s.version!==1||s.worldId!==w.worldId||
     !int(s.seq)||!shape(s.homes,GUEST_HOUSE_KEYS))fail();
  let minimumSeq=0n,hasInvitation=false;
  const ids=new Map(allBirds(w).map(b=>[b.id,b]));
  const deaths=new Map(w.lifecycle.birds.filter(r=>r.death).map(r=>[r.birdId,r.death.tick]));
  for(const key of GUEST_HOUSE_KEYS){
    const h=GUEST_HOMES[key],rows=s.homes[key];
    if(!Array.isArray(rows)||rows.length>LIMIT||rows.length>ids.size)fail();
    const seen=new Set();
    for(const b of rows){
      if(!shape(b,['birdId','meeting','invitation','lastGarden','visitCount','lastVisit'])||
         !birdId(b.birdId)||!ids.has(b.birdId)||seen.has(b.birdId)||
         !validGardenMark(b.meeting,h,b.birdId,w,true)||!int(b.visitCount))fail();
      // Historic companions may be archived. Same-tick farewell and play are valid.
      const owner=ids.get(b.birdId),end=deaths.get(b.birdId)??w.tick;
      if(!['juvenile','adult'].includes(owner.stage)||b.meeting.tick<owner.bornTick||b.meeting.tick>end)fail();
      seen.add(b.birdId);minimumSeq+=1n;
      if(b.invitation===null){
        if(b.lastGarden!==null||b.visitCount!==0||b.lastVisit!==null)fail();
        continue;
      }
      if(!validGardenMark(b.invitation,h,b.birdId,w)||!validGardenMark(b.lastGarden,h,b.birdId,w)||
         b.invitation.gardenVisit<b.meeting.gardenVisit||b.invitation.tick<b.meeting.tick||
         b.lastGarden.gardenVisit<b.invitation.gardenVisit||b.lastGarden.tick<b.invitation.tick||
         b.lastGarden.tick>end||b.lastVisit?.tick>end||
         (b.lastVisit!==null&&!validHomeMark(b.lastVisit,h,b,w)))fail();
      hasInvitation=true;
      // Meet was counted above. Each visit costs an arrival and a return,
      // except for the one open visit (subtracted after validating active).
      minimumSeq+=1n+2n*BigInt(b.visitCount)+(b.lastVisit===null?0n:1n);
      // Only count reunions evidenced by the two retained garden marks.
      if(['cueId','choice','gardenVisit','tick'].some(k=>b.invitation[k]!==b.lastGarden[k]))minimumSeq+=1n;
    }
  }
  if(s.active!==null){
    const a=s.active;
    if(!shape(a,['key','birdId','visitNo','companionIds'])||!guestHome(a.key)||!birdId(a.birdId)||
       !oneCompanion(a.companionIds,a.birdId))fail();
    const b=bookmark(s,a.key,a.birdId);
    if(!b||!b.invitation||!int(a.visitNo,1)||a.visitNo!==b.visitCount)fail();
    // An old resident's active visit may become interrupted during lifecycle changes.
    // Keeping it valid here allows a safe return without attributing it to a successor.
    minimumSeq-=1n;
  }
  // A saturated last return is allowed to leave the counter at MAX.
  const seq=BigInt(s.seq);
  if(!hasInvitation&&seq!==minimumSeq)fail();
  if(minimumSeq>seq+(s.seq===MAX&&s.active===null?1n:0n))fail();
  return s;
}
const valid=(s,w)=>{try{validateGuestFriendships(s,w);return true;}catch{return false;}};

/** Director route v2 expects booleans for BOTH households; null hides malformed data.
 * The selected participant's own invitation is never inferred by display name or inheritance. */
export function guestInvitationProjection(w,s,id){
  if(!valid(s,w)||!known(w,id)||!w.birds.some(b=>b.id===id&&b.home==='resident'&&isAlive(w,b)))return null;
  return Object.fromEntries(GUEST_HOUSE_KEYS.map(key=>[key,bookmark(s,key,id)?.invitation!=null]));
}
export function guestGardenProjection(w,s,key,ui){
  const h=guestHome(key),id=ui?.selected;
  if(!h||!ui||!valid(s,w)||s.active!==null||!gardenSafe(w,h,id,ui))return null;
  const b=bookmark(s,key,id);
  return {key,guestIds:[...h.hostIds],birdId:id,spot:h.spot,
    stage:!b?'new':b.invitation?'invited':'met',
    cues:copy(h.cues),choices:copy(GUEST_GARDEN_CHOICES),
    previous:b?.lastGarden?copy(b.lastGarden):null,
    firstMeeting:b?copy(b.meeting):null};
}
/** Existing visit renderer can project a bookmark. If a different bird is selected
 * or actual health/field safety no longer permits the visit, expose return only. */
export function guestVisitProjection(w,s,ui){
  if(!ui||!valid(s,w)||s.active===null)return null;
  const a=s.active,b=bookmark(s,a.key,a.birdId),h=GUEST_HOMES[a.key];
  if(ui.selected!==a.birdId||!homeSafe(w,a.birdId,ui,'friend-visit'))
    return {status:'return-required',key:a.key,birdId:a.birdId,visitNo:a.visitNo};
  const current=b.lastVisit?.visitNo===a.visitNo?b.lastVisit:null;
  const previous=b.lastVisit&&b.lastVisit.visitNo<a.visitNo?b.lastVisit:null;
  return {status:current?'spent':'arrived',key:a.key,birdId:a.birdId,guestIds:[...h.hostIds],visitNo:a.visitNo,
    suggestedPlayId:(current||previous)?.playId??cueFor(h,b.invitation.cueId).playId,
    previous:previous?copy(previous):null,current:current?copy(current):null,
    plays:copy(h.plays)};
}
/** A typed, durable bookmark projection, NOT a world.journal row.
 * NPC IDs must never be passed into the strict v26 journal.ids or bird roster. */
export function guestMemoryCandidate(w,s,key,id){
  const h=guestHome(key);
  if(!h||!valid(s,w))return null;
  const last=bookmark(s,key,id)?.lastVisit;
  if(!last)return null;
  return {kind:'guest-friend-home-memory',memoryKey:`f3:${key}:${id}:${last.visitNo}`,
    worldId:w.worldId,householdId:key,residentIds:[...last.companionIds],guestIds:[...h.hostIds],
    speakerId:last.speakerId,playId:last.playId,choice:last.choice,tick:last.tick,visitNo:last.visitNo};
}
const reject=(s,reason)=>({changed:false,state:s,reason});
const accept=(s,w,next,result)=>{next.seq=s.seq===MAX?MAX:s.seq+1;validateGuestFriendships(next,w);return {changed:true,state:next,...result};};
/** Token is captured at render, then checked against freshly loaded world AND state
 * in the same store transaction. Context is the host's verified view, not DOM input.
 * No randomness, clock read, world mutation, event id allocation, or save write here. */
export function guestStoryTransition(w,s,token,ui){
  if(!valid(s,w))return reject(s,'invalid-state');
  if(!token||!ui||!int(ui.view)||token.view!==ui.view||token.worldId!==w.worldId||
     token.revision!==w.revision||token.seq!==s.seq)return reject(s,'stale');
  const h=guestHome(token.key),id=token.birdId;
  if(!h||!birdId(id)||!known(w,id))return reject(s,'identity');
  const b=bookmark(s,h.id,id);
  if(token.action==='return'){
    // Return is always offered, even after a health change, a queued event, or succession.
    // The host rechecks its own view and performs real return/cancel independently.
    if(ui.panel!=='friend-visit'||!s.active||s.active.key!==h.id||s.active.birdId!==id||
       token.visitNo!==s.active.visitNo)return reject(s,'visit');
    const next=copy(s);next.active=null;
    return accept(s,w,next,{kind:'returned',key:h.id,birdId:id});
  }
  if(s.seq===MAX)return reject(s,'capacity');
  if(ui.selected!==id)return reject(s,'selection');
  if(token.action==='meet'||token.action==='garden-play'){
    if(s.active||!gardenSafe(w,h,id,ui)||token.gardenVisit!==w.encounters.garden.visits[h.gardenId])return reject(s,'garden');
    const cue=cueFor(h,token.cueId);
    if(!cue)return reject(s,'choice');
    const mark={cueId:cue.id,speakerId:cue.speakerId,companionIds:[id],gardenVisit:token.gardenVisit,tick:w.tick};
    if(token.action==='meet'){
      if(b)return reject(s,'already-met');
      if(s.homes[h.id].length>=LIMIT)return reject(s,'capacity');
      const next=copy(s);next.homes[h.id].push({birdId:id,meeting:mark,invitation:null,lastGarden:null,visitCount:0,lastVisit:null});
      return accept(s,w,next,{kind:'met',key:h.id,birdId:id,speakerId:cue.speakerId});
    }
    if(!b||!choiceIds.includes(token.choice))return reject(s,'choice');
    const gardenMark={...mark,choice:token.choice};
    if(b.lastGarden&&b.lastGarden.gardenVisit===mark.gardenVisit&&b.lastGarden.cueId===mark.cueId&&
       b.lastGarden.choice===gardenMark.choice)return reject(s,'same-choice');
    const next=copy(s),entry=bookmark(next,h.id,id);
    if(!entry.invitation)entry.invitation=copy(gardenMark);
    entry.lastGarden=gardenMark;
    return accept(s,w,next,{kind:b.invitation?'garden-reconnected':'invited',key:h.id,birdId:id,
      speakerId:cue.speakerId,choice:token.choice,cueId:cue.id});
  }
  if(token.action==='start-visit'){
    if(s.active||!b?.invitation||!homeSafe(w,id,ui,'friends'))return reject(s,'visit');
    if(b.visitCount===MAX)return reject(s,'capacity');
    const next=copy(s),entry=bookmark(next,h.id,id);entry.visitCount++;
    next.active={key:h.id,birdId:id,visitNo:entry.visitCount,companionIds:[id]};
    return accept(s,w,next,{kind:'arrived',key:h.id,birdId:id,visitNo:entry.visitCount});
  }
  if(token.action==='home-play'){
    const a=s.active,play=playFor(h,token.playId);
    if(!a||a.key!==h.id||a.birdId!==id||token.visitNo!==a.visitNo||
       !homeSafe(w,id,ui,'friend-visit'))return reject(s,'visit');
    if(b.lastVisit?.visitNo===a.visitNo)return reject(s,'already-spent');
    if(!play||!GUEST_HOME_CHOICES.includes(token.choice))return reject(s,'choice');
    const next=copy(s),entry=bookmark(next,h.id,id);
    entry.lastVisit={visitNo:a.visitNo,speakerId:play.speakerId,companionIds:[...a.companionIds],
      playId:play.id,choice:token.choice,tick:w.tick};
    return accept(s,w,next,{kind:'spent',key:h.id,birdId:id,
      memory:guestMemoryCandidate(w,{...next,seq:s.seq+1},h.id,id)});
  }
  return reject(s,'action');
}
