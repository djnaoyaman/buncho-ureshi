// C candidate: read-only observation trail. No gameplay, save or reward mutation.
import {
 COMPANION_GARDEN_MEMORY,COMPANION_WATER_MEMORY,companionWaterScenes,
 validCompanionMemory,validCompanionWaterMemory,companionReady
} from './garden-companion-memory.js';
import {homeCompanionCandidates} from './engine.js';
import {crowScene} from './garden-crows.js';

const birdId=id=>typeof id==='string'&&/^b[1-9]\d{0,15}$/.test(id);
const eventId=id=>typeof id==='string'&&/^e[1-9]\d{0,15}$/.test(id);
const int=n=>Number.isSafeInteger(n)&&n>=0;
const routes=Object.freeze({
 listen:Object.freeze({place:'komorebi',choice:'listen',label:'ゆれる はっぱ'}),
 look:Object.freeze({place:'komorebi',choice:'look',label:'えだの ひかり'}),
 ripple:Object.freeze({place:'mizukagami',choice:'ripple',label:'水の わ'}),
 mirror:Object.freeze({place:'mizukagami',choice:'mirror',label:'水に うつる かお'})
});
const colors=['white','sakura','silver','cinnamon','juvenile'];
const stages=['juvenile','adult'];

export function memoryTrailToken(w){
 return w&&typeof w.worldId==='string'&&w.worldId.length>0&&int(w.revision)
  ?{worldId:w.worldId,revision:w.revision}:null;
}
const current=(w,token)=>!!memoryTrailToken(w)&&token?.worldId===w.worldId&&token?.revision===w.revision;
function uniqueRoster(w){
 if(!Array.isArray(w?.birds)||w.archive!==undefined&&!Array.isArray(w.archive))return null;
 const all=[...w.birds,...(w.archive||[])],map=new Map();
 for(const b of all){
  if(!birdId(b?.id)||map.has(b.id))return null;
  map.set(b.id,b);
 }
 return map;
}

// For historic records, current name/color only; no historical stage invented
// for the glade, whose record does not store it.
function project(entry,roster){
 if(!entry||!eventId(entry.id)||!int(entry.tick)||!int(entry.at)||!Array.isArray(entry.ids)||
    !entry.ids.length||entry.ids.length>2||new Set(entry.ids).size!==entry.ids.length||
    !entry.ids.every(id=>birdId(id)&&roster.has(id))||!entry.data||typeof entry.data!=='object'||
    Array.isArray(entry.data))return null;
 const {choice}=entry.data;
 const isGlade=entry.kind===COMPANION_GARDEN_MEMORY;
 const isWater=entry.kind===COMPANION_WATER_MEMORY;
 if(!isGlade&&!isWater)return null;
 if(isGlade&&(!['listen','look'].includes(choice)||!validCompanionMemory(entry)))return null;
 if(isWater&&(!['ripple','mirror'].includes(choice)||!validCompanionWaterMemory(entry)))return null;
 const participants=entry.ids.map((id,i)=>{
  const b=roster.get(id);
  if(typeof b.name!=='string'||!colors.includes(b.color))return null;
  return {id,name:b.name,color:b.color,
   stage:isWater?entry.data.stages[i]:null,
   pose:isWater?entry.data.replies[i][0]:null,
   reaction:isWater?entry.data.replies[i][1]:entry.result};
 });
 if(participants.some(p=>!p||p.stage!==null&&!stages.includes(p.stage)))return null;
 return {id:entry.id,tick:entry.tick,at:entry.at,kind:entry.kind,choice,
  place:routes[choice].place,label:isWater?companionWaterScenes[choice]:routes[choice].label,
  participants};
}

// Never merge a transient event into a saved memory; journal is authoritative.
// Duplicate IDs are ambiguous and are excluded, even if the copies agree.
function observations(w,subjectId=null){
 const roster=uniqueRoster(w);
 if(!roster||!Array.isArray(w?.journal)||!int(w.tick)||subjectId!==null&&!roster.has(subjectId))return [];
 const counts=new Map();
 for(const row of w.journal)counts.set(row?.id,(counts.get(row?.id)||0)+1);
 return w.journal.filter(row=>row&&counts.get(row.id)===1&&row.tick<=w.tick)
  .map(row=>project(row,roster)).filter(row=>row&&(subjectId===null||row.participants.some(p=>p.id===subjectId)))
  .sort((a,b)=>b.tick-a.tick||b.at-a.at||b.id.localeCompare(a.id,'en',{numeric:true}));
}
export function gardenMemoryOptions(w,token,subjectId){
 if(!current(w,token)||!birdId(subjectId))return [];
 return observations(w,subjectId);
}

export function savedPairWaterObservation(w,token,sourceId){
 if(!current(w,token)||!eventId(sourceId))return null;
 return observations(w).find(row=>row.id===sourceId&&row.kind===COMPANION_WATER_MEMORY&&row.participants.length===2)||null;
}

// Both sides must be actual, distinct observations by the selected real bird.
// Record order and companions are not silently conflated; comparison is a
// temporary view, not a new combined event.
export function compareGardenMemories(w,token,subjectId,firstId,secondId){
 if(!eventId(firstId)||!eventId(secondId)||firstId===secondId)return null;
 const list=gardenMemoryOptions(w,token,subjectId);
 const a=list.find(x=>x.id===firstId),b=list.find(x=>x.id===secondId);
 if(!a||!b||a.choice===b.choice)return null;
 const panel=row=>({...row,subject:row.participants.find(p=>p.id===subjectId)});
 const samePair=a.participants.length===2&&b.participants.length===2&&
  a.participants.every(p=>b.participants.some(q=>q.id===p.id));
 return {subjectId,mode:a.place!==b.place?'two-gardens':samePair?'same-pair':'two-observations',
  first:panel(a),second:panel(b),note:'名前・色はいま。しぐさは 日記の きろく。'};
}

// Route *proposal*, NOT authorization or a write. nowMs is the caller's
// sampled time, not a clock read here. The current UI and transaction must
// independently re-run native pairGuideSafePlan and its crow checks.
export function memoryTrailOutingProposal(w,token,subjectId,firstId,secondId,sourceId,peerId,nowMs){
 // Guest visits retain field.place === 'home'. Keep diary reading available,
 // but offer a new outing only before meeting a guest or after returning.
 if(!w||(Object.hasOwn(w,'guestFriendships')&&w.guestFriendships?.active!==null))return null;
 const comparison=compareGardenMemories(w,token,subjectId,firstId,secondId);
 if(!comparison||!birdId(peerId)||peerId===subjectId||![firstId,secondId].includes(sourceId))return null;
 if(w.field?.place!=='home'||w.paused||w.encounters?.garden?.open!==false||
  w.encounters?.active!==null||!Array.isArray(w.encounters?.queue)||w.encounters.queue.length||
  w.encounters?.raptor?.active!==null)return null; // native inactive sentinel is null
 const a=w.birds.find(b=>b.id===subjectId),b=w.birds.find(b=>b.id===peerId);
 const ready=x=>companionReady(w,x)&&x.needs?.food>=60&&x.needs.energy>=60&&
  x.action?.target===null&&!['nest','incubate','brood','court'].includes(x.action.kind);
 if(!ready(a)||!ready(b)||!homeCompanionCandidates(w,a).some(peer=>peer.id===peerId))return null;
 const row=comparison.first.id===sourceId?comparison.first:comparison.second,route=routes[row.choice];
 const crow=w.encounters.crow;
 // Never guess a crow's elapsed time. For a matching historical/active
 // arrival, require an explicit current sample (clock remains in caller).
 if(!crow||crow.lastArrivalAt!==null&&crow.gardenId===route.place){
  if(!crow||!int(nowMs))return null;
  const scene=crowScene({...w,encounters:{...w.encounters,
   garden:{...w.encounters.garden,id:route.place,open:true},
   gardenFriends:{...w.encounters.gardenFriends,attendees:[a.id,b.id]}}},nowMs);
  if(scene?.retreat||scene?.phase==='visiting')return null;
 }
 return {sourceId,subjectId,peerId,...route,needsNativeApproval:true};
}
