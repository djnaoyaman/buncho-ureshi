// C02-PENDING: a read-only boundary between a real diary card and Studio v1.
// No DOM, clock, random, storage, album, frame, World mutation or editor history.
import {memoryTrailToken,savedPairWaterObservation} from './garden-memory-trail.js';
import {pairWaterArtDraft} from './garden-pair-water-art.js';
import {validateStudioState} from './studio.js';
const MAX_RAW=64000;
const ownRecord=x=>x!==null&&typeof x==='object'&&Object.getPrototypeOf(x)===Object.prototype;
const rawReadable=x=>x===null||typeof x==='string';
const fields=['worldId','revision','subjectId','eventId','focus'];
const fail=reason=>({kind:'retain',reason});
const sameSelection=(a,b)=>ownRecord(a)&&ownRecord(b)&&
 fields.every(k=>Object.hasOwn(a,k)&&Object.hasOwn(b,k)&&a[k]===b[k])&&
 Object.keys(a).length===fields.length&&Object.keys(b).length===fields.length;
const safePhotoIds=ids=>Array.isArray(ids)&&ids.every(id=>typeof id==='string'&&id.length>0&&id.length<=100&&!/[\u0000-\u001f\u007f]/.test(id))&&new Set(ids).size===ids.length;
function validDraft(state,photoIds){
 try{return safePhotoIds(photoIds)&&validateStudioState(state,photoIds)&&JSON.stringify(state).length<=MAX_RAW;}
 catch{return false;}
}
export function pairWaterStoredDraftKind(raw,photoIds){
 if(!safePhotoIds(photoIds)||!rawReadable(raw))return 'unavailable';
 if(raw===null)return 'missing';
 if(raw.length>MAX_RAW)return 'invalid';
 try{return validDraft(JSON.parse(raw),photoIds)?'valid':'invalid';}
 catch{return 'invalid';}
}
// For the all-birds diary, anchor subjectId to an actual participant of the
// clicked card. Archived participants are valid; unrelated IDs are not.
export function preparePairWaterCard(world,selection,photoIds){
 try{
  if(!ownRecord(selection)||Object.keys(selection).length!==fields.length||
     !fields.every(k=>Object.hasOwn(selection,k))||!safePhotoIds(photoIds))return null;
  const token=memoryTrailToken(world);
  if(!token||selection.worldId!==token.worldId||selection.revision!==token.revision)return null;
  const row=savedPairWaterObservation(world,token,selection.eventId);
  if(!row||!row.participants.some(p=>p.id===selection.subjectId))return null;
  const draft=pairWaterArtDraft(world,token,selection.eventId,selection.focus);
  if(!draft||!validDraft(draft.state,photoIds)||Object.hasOwn(draft.state,'memory'))return null;
  return {selection:Object.fromEntries(fields.map(k=>[k,selection[k]])),draft};
 }catch{return null;}
}
// Explicit use-card click only. The controller samples actual raw strings
// at preview and commit; undefined = unavailable, null = missing. Never log or
// persist auxiliary pending data or raw strings. A drag must settle natively.
export function decidePairWaterCard(world,pending,context){
 if(context?.action==='keep-work'||context?.action==='cancel')return fail('cancelled');
 if(context?.action!=='use-card')return fail('explicit-choice-required');
 try{
  if(!ownRecord(pending)||!sameSelection(pending.selection,context.selection))return fail('stale-selection');
  const fresh=preparePairWaterCard(world,context.selection,context.photoIds);
  if(!fresh||JSON.stringify(fresh.draft)!==JSON.stringify(pending.draft))return fail('stale-or-altered-preview');
  if(context.dragActive!==false)return fail('settle-native-drag');
  if(!rawReadable(context.previewRaw)||!rawReadable(context.currentRaw))return fail('storage-unavailable');
  if(context.previewRaw!==context.currentRaw)return fail('stored-draft-changed');
  if(!validDraft(context.currentStudioState,context.photoIds))return fail('invalid-current-work');
  const savedKind=pairWaterStoredDraftKind(context.currentRaw,context.photoIds);
  if(savedKind==='unavailable')return fail('storage-unavailable');
  // Keep the native invalidSaved no-overwrite guard. Editable PNG may be
  // allowed, but the host must never interpret this as permission to reset.
  const persistence=savedKind==='invalid'?'png-only-preserve-raw':'native-edit';
  return {kind:'apply-via-native-edit',persistence,savedKind,state:fresh.draft.state,
    transcript:fresh.draft.transcript,note:fresh.draft.note};
 }catch{return fail('invalid-context');}
}
