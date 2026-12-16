import {advanceTo,bumpRevision,TICK_MS} from './engine.js';
import {ageTicks,isAlive,LIFE_RULES} from './life-care.js';
import {captureAway,finishAway,notePresence} from './away-reports.js';

export function familyMinutesLeft(w){
 let left=Infinity;
 for(const bird of w.birds){
  if(bird.home!=='resident'||!isAlive(w,bird))continue;
  left=Math.min(left,Math.max(0,LIFE_RULES.lifespanTicks-ageTicks(w,bird)));
 }
 return left;
}

function pendingTicks(w,now){
 if(!Number.isSafeInteger(now)||now<0||now>8640000000000000)return 0;
 return Math.max(0,Math.floor((now-Math.max(w.lastUpdated,w.clock.originAt))/TICK_MS));
}

// A zero-length skipped summary is representable in every current save.
// No dates are written on a clock jump until the player checks their device.
export function familyTimeHeld(w){
 const s=w.offlineSummary;
 return !!(w.paused&&s&&s.skipped>0&&s.ticks===0&&s.fromTick===w.tick&&s.toTick===w.tick&&s.skipped>=familyMinutesLeft(w));
}
export function crossesFamilyLifetime(w,now){
 if(w.paused)return false;
 const count=pendingTicks(w,now);
 return count>0&&familyMinutesLeft(w)<=count;
}
export function advanceHomeClock(w,now,{present=false}={}){
 if(familyTimeHeld(w))return w;
 const observed=present&&(!w.careRules||now-w.careRules.seenAt<=15000);
 if(!observed&&crossesFamilyLifetime(w,now)){
  w.offlineSummary={ticks:0,skipped:pendingTicks(w,now),newBirds:0,fromTick:w.tick,toTick:w.tick};
  w.paused=true;
  bumpRevision(w);
  return w;
 }
 return advanceTo(w,now,{present:observed});
}

// Check again against the fresh world. Correcting a device clock replays only
// the actual gap. Otherwise skip story time, never the real care/contract clock.
export function confirmFamilyTime(w,now=Date.now()){
 if(!familyTimeHeld(w))return false;
 if(!Number.isSafeInteger(now)||now<0||now>8640000000000000)throw new Error('端末の日時を確認してください。');
 const count=pendingTicks(w,now),remaining=familyMinutesLeft(w);
 w.offlineSummary=null;
 if(count>0&&count>=remaining){
  advanceTo(w,now,{present:false});
  notePresence(w,now);
  // Let the player start the final real-world day deliberately.
  w.paused=remaining<=1440;
 }else{
  w.paused=false;
  advanceObservedWorld(w,now,{returning:true});
  if(familyMinutesLeft(w)<=1440)w.paused=true;
 }
 bumpRevision(w);
 return true;
}

/** Keep presence separate from gameplay revisions and pending decision tokens. */
export function advanceObservedWorld(w,now=Date.now(),{returning=false,advance=true,observedAt=now,active=true}={}){
 if(familyTimeHeld(w))return w;
 const context=returning?captureAway(w):null;
 if(advance)advanceHomeClock(w,now,{present:active&&!returning});
 if(familyTimeHeld(w))return w;
 if(returning)finishAway(w,context,observedAt,{allowBirds:advance});else notePresence(w,observedAt);
 return w;
}
