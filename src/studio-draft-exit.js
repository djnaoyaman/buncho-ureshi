// C02-EXIT01: read-only exit decision for the Studio editor.
// This does not save, cancel, dispose, export or navigate. The caller owns all
// effects. No draft bytes, photo IDs or user text appear in returned DTOs.
import {STUDIO_DRAFT_MAX_CHARS} from './studio-draft-gate.js';
const natural=n=>Number.isSafeInteger(n)&&n>=0;
const flags=['authored','draftValid','inputPending','dragPending','applyingCard'];
const dataOK=s=>s&&typeof s==='object'&&natural(s.requestId)&&natural(s.revision)&&
 natural(s.pendingWrites)&&flags.every(k=>typeof s[k]==='boolean');
const result=(kind,reason,s)=>Object.freeze({kind,reason,requestId:s.requestId,revision:s.revision});
const unknown=()=>Object.freeze({kind:'retain',reason:'unknown-editor-state',requestId:null,revision:null});

/**
 * currentRaw: exact JSON bytes of the CURRENT editor, not prior saved state.
 * storedRaw: current synchronous read; undefined means read failed; null means absent.
 * pendingWrites counts authored submissions (not the untouched initial template).
 * applyingCard means the child explicitly selected "use-card"; merely showing a
 * preview is not an edit. inputPending/dragPending are uncommitted user gestures.
 * revision must advance on every user input/gesture, not only successful writes.
 * requestId is unique per navigation attempt within the mount.
 */
export function planStudioExit(s){
 if(!dataOK(s))return unknown();
 if(s.inputPending||s.dragPending)return result('retain','unfinished-edit',s);
 if(s.pendingWrites>0||s.applyingCard)return result('wait','saving',s);
 if(!s.authored)return result('leave','untouched',s);
 if(s.draftValid!==true||typeof s.currentRaw!=='string'||s.currentRaw.length<1||s.currentRaw.length>STUDIO_DRAFT_MAX_CHARS)
  return result('retain','draft-not-confirmed',s);
 if(s.currentRaw===s.storedRaw)return result('leave','exact-draft-present',s);
 if(s.storedRaw!==null&&typeof s.storedRaw!=='string')
  return result('retain','storage-unavailable',s);
 return result('retain',s.storedRaw===null?'draft-not-present':'draft-differs',s);
}

/**
 * Optional explicit escape hatch: "保存せずに移動" / "作業を残せないまま移動".
 * Never persist or delete the stored work; never treat preview generation or
 * a PNG download click as confirmation of local-draft persistence.
 * A prior confirmation only applies to the same current request, revision and
 * risk. The host must re-read and invoke immediately before its navigation.
 */
export function chooseStudioExit(s,consent=null){
 const plan=planStudioExit(s);
 if(plan.kind==='leave')return plan;
 if(plan.requestId===null)return plan;
 if(consent&&consent.action==='leave-without-confirmed-save'&&
  consent.requestId===plan.requestId&&consent.revision===plan.revision&&
  consent.reason===plan.reason)
  return result('leave','explicit-unconfirmed-save',s);
 return plan;
}

// Browser-native closing/reloading can only request a platform prompt, never
// force navigation to wait for a Promise. The host installs the listener
// conditionally and removes it when the editor is safe or disposed.
export function shouldPromptStudioUnload(s){
 return planStudioExit(s).kind!=='leave';
}
