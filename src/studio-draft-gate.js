// Isolated C02 candidate. No direct storage, World, clock, RNG, DOM or history access.
// Every participating editor must use the SAME exclusive lock. Legacy open tabs
// that ignore that lock cannot be made atomic by localStorage.
export const STUDIO_DRAFT_LOCK='buncho-ureshi-studio-v1';
export const STUDIO_DRAFT_MAX_CHARS=64000;
const rawReadable=x=>x===null||typeof x==='string';
const retain=reason=>({kind:'retain',reason});
function validRaw(raw,validateState) {
 if(typeof raw!=='string'||raw.length>STUDIO_DRAFT_MAX_CHARS||typeof validateState!=='function')return false;
 try{return validateState(JSON.parse(raw))===true;}catch{return false;}
}
// Pure plan. Raw means the exact UTF-16 string, not a normalized JSON object.
// Broken prior data may be replaced only by the native explicitly confirmed reset.
export function planStudioDraftWrite({expectedRaw,currentRaw,nextRaw,validateState,explicitReset=false}={}) {
 if(!rawReadable(expectedRaw)||!rawReadable(currentRaw))return retain('storage-unavailable');
 if(expectedRaw!==currentRaw)return retain('stored-draft-changed');
 if(!validRaw(nextRaw,validateState))return retain('invalid-next-work');
 if(currentRaw!==null&&!validRaw(currentRaw,validateState)&&explicitReset!==true)return retain('invalid-prior-preserve');
 if(currentRaw===nextRaw)return {kind:'unchanged'};
 return {kind:'write'};
}
// Dependency-injected transport contract: requestLock(name, cb) must provide
// an exclusive lock shared across all Studio mounts in the same origin.
// readRaw, writeRaw and validateState must be synchronous; prepare may await
// a read-only validated World snapshot inside that lock. No nested lock request.
// All output is status-only: never leak raw data, IDs or exception text to logs.
export function createStudioDraftGate({initialRaw,requestLock,readRaw,writeRaw,validateState}={}) {
 let expectedRaw=initialRaw,tail=Promise.resolve(),externalMutation=false;
 // An observed change from another document invalidates this editor, even
 // if that document later restores byte-identical data (ABA). No new keys.
 // The host calls this only for the relevant localStorage change; the flag
 // is mount-scoped and deliberately is not reset until a fresh mount.
 const noteExternalStorageChange=()=>{externalMutation=true;};
 const live=check=>{try{return typeof check==='function'&&check()===true;}catch{return false;}};
 const read=()=>{try{return readRaw();}catch{return undefined;}};
 function submit(job={}) {
  if(!job||typeof job!=='object')return Promise.resolve(retain('invalid-request'));
  // Snapshot scalar options now, not on a later turn. nextRaw is an immutable
  // string captured when the editor made the change.
  const {nextRaw,prepare,stillCurrent,explicitReset=false,requiredRaw}=job;
  const hasRequired=Object.hasOwn(job,'requiredRaw');
  const fresh=typeof prepare==='function';
  if(fresh?(nextRaw!==undefined||explicitReset===true):(prepare!==undefined||typeof nextRaw!=='string'))
    return Promise.resolve(retain('invalid-request'));
  if(hasRequired&&!rawReadable(requiredRaw))return Promise.resolve(retain('storage-unavailable'));
  const run=async()=>{
   if(!live(stillCurrent))return retain('inactive-editor');
   if(externalMutation)return retain('stored-draft-changed');
   if(typeof requestLock!=='function'||typeof readRaw!=='function'||typeof writeRaw!=='function')return retain('lock-or-storage-unavailable');
   try {
    return await requestLock(STUDIO_DRAFT_LOCK,async()=>{
     if(!live(stillCurrent))return retain('inactive-editor');
     if(externalMutation)return retain('stored-draft-changed');
     const before=read();
     if(!rawReadable(expectedRaw)||!rawReadable(before))return retain('storage-unavailable');
     if(expectedRaw!==before||(hasRequired&&requiredRaw!==before))return retain('stored-draft-changed');
     // The prepared raw is a newly serialized validated draft, or null to
     // retain existing work. The gate never opens or alters a World.
     let candidate=nextRaw;
     if(fresh) {
      try{candidate=await prepare();}catch{return retain('fresh-preparation-failed');}
      if(candidate===null)return retain('fresh-preparation-retained');
     }
     if(!live(stillCurrent))return retain('inactive-editor');
     if(externalMutation)return retain('stored-draft-changed');
     const plan=planStudioDraftWrite({expectedRaw,currentRaw:read(),nextRaw:candidate,validateState,explicitReset});
     if(plan.kind==='unchanged')return {kind:'unchanged'};
     if(plan.kind!=='write')return plan;
     // No await between final comparison and synchronous localStorage write.
     // Non-cooperating, already-open old clients remain a documented limitation.
     try{if(writeRaw(candidate)===false)return retain('write-failed');}catch{return retain('write-failed');}
     expectedRaw=candidate;
     return {kind:'saved'};
    });
   }catch{return retain('lock-failed');}
  };
  // Per-mount FIFO for rapid gestures; independent mounts share requestLock.
  const jobResult=tail.then(run);
  tail=jobResult.then(()=>undefined,()=>undefined);
  return jobResult;
 }
 return Object.freeze({submit,noteExternalStorageChange});
}
