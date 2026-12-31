// B08: a one-turn, bird-led follow-up to the EXISTING ordinary homeSignal.
// No saved fields, world/DOM/storage writes, clock, random, reward, or sound.
import {homeSignal,homeFamilySignal} from './home-care-response.js';

const preferences=['静かな枝','探検','水浴び','おしゃべり'];
const stages=['adult','juvenile'],colors=['white','sakura','silver','cinnamon'];
const choices=['copy','stay'], phases=['cue','joined','rested','closed'];
const validKey=x=>typeof x==='string'&&x.length>0&&x.length<=4096;
const int=x=>Number.isSafeInteger(x)&&x>=0;
const stat=x=>Number.isFinite(x)&&x>=0&&x<=100;
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const signalKeys=['worldId','revision','birdId','pose','line','perched','choice'];
// Excludes first-care, journal replay, family, garden, and arbitrary receipts.
const sameSignal=(a,b)=>!!a&&!!b&&Object.keys(a).length===signalKeys.length&&
 signalKeys.every(k=>Object.hasOwn(a,k)&&a[k]===b[k]);
// Normalized frame uses the native sprite aspect (85:100). The existing
// atlas crop can extend beyond the sprite's nominal box (young silver left
// reaches 118.2%, right can start at -20%). Reserve the full crop in a
// padded frame. Finger SVG reuses its existing 10/58 contact anchor.
export const ENCORE_PORTRAIT=freeze({aspect:0.85,sprite:{x:0.175,y:0.04,width:0.65,height:0.65},
 finger:{centerX:0.526,contactY:0.67375,width:0.60,anchorY:10/58}});


function live(w,b,c){
 if(!w||!b||!c||c.nativeReady!==true||c.source!=='ordinary'||c.otherFlow!==false||
    c.alive!==true||c.visible!==true||c.tabCurrent!==true||c.sheetOpen!==true||
    c.pending!==false||c.moving!==false||c.panel!=='garden'||c.selectedId!==b.id||
    ![w.worldId,b.id,c.viewKey,c.tabKey,c.turnKey].every(validKey)||
    !int(w.revision)||!int(b.bornTick)||!validKey(b.name)||
    b.home!=='resident'||!stages.includes(b.stage)||!colors.includes(b.color)||
    !preferences.includes(b.preference)||!Array.isArray(b.parents)||
    ![b.personality?.curiosity,b.personality?.sociability,b.personality?.caution].every(stat)||
    ![b.needs?.food,b.needs?.energy].every(n=>stat(n)&&n>=60)||
    b.action?.kind!=='rest'||b.action.target!==null||!int(b.action.startedTick)||
    w.field?.place!=='home'||w.field.hostId!==null||w.guestFriendships?.active||
    !w.encounters?.garden||w.encounters.garden.open!==false||
    !w.encounters?.raptor||w.encounters.raptor.active||
    w.encounters.active||!Array.isArray(w.encounters.queue)||w.encounters.queue.length||
    !Array.isArray(w.birds)||!w.birds.includes(b)||w.birds.filter(x=>x?.id===b.id).length!==1||
    (w.archive!==undefined&&!Array.isArray(w.archive))||(w.archive||[]).some(x=>x?.id===b.id)||!Array.isArray(w.lifecycle?.birds))return null;
 // Match ordinary home care priority; fail closed if the current resident
 // roster/lifecycle is incomplete. No condition/death is changed.
 for(const bird of w.birds.filter(x=>x?.home==='resident')){
   const rows=w.lifecycle.birds.filter(x=>x?.birdId===bird.id);
   if(rows.length!==1||rows[0].death!==null||rows[0].condition!==null||!Array.isArray(bird.parents))return null;
 }
 const lead=homeSignal(w,b);
 if(!lead||lead.choice!==null)return null;
 const [curiosity,sociability,caution]=[b.personality.curiosity,b.personality.sociability,b.personality.caution];
 const profile=caution>Math.max(curiosity,sociability)||b.preference==='静かな枝'?'quiet':
   b.preference==='水浴び'?'water':b.preference==='おしゃべり'?'social':'explorer';
 const identity=JSON.stringify(['B08',w.worldId,b.id,b.bornTick,b.name,b.stage,b.color,b.preference,
   curiosity,sociability,caution,b.action.startedTick,c.viewKey,c.tabKey,c.turnKey]);
 return {identity,worldId:w.worldId,revision:w.revision,birdId:b.id,stage:b.stage,profile,lead};
}

function source(w,b,l,firstChoice){
 if(!choices.includes(firstChoice))return null;
 const reply=homeSignal(w,b,firstChoice,l.lead);
 // Existing family echo has priority, not an extra parallel invitation.
 if(!reply||homeFamilySignal(w,b,reply))return null;
 return reply;
}

// Each cue follows the ACTUAL first answer and contains a readable still
// pose + an optional printed call (not audio). Never claim a new perch,
// movement, object contact, actual bath or new memory from this view play.
function moments(l,reply){
 const copied=reply.choice==='copy';
 const fixed={perched:reply.perched,location:reply.perched?'finger':'same-spot'};
 const parts=(cue,joined,label)=>({cue:{...fixed,...cue},joined:{...fixed,...joined},label});
 const at=reply.perched?'ゆびの上で':'その場所で';
 if(l.profile==='quiet')return copied?
  parts({pose:'left',mark:null,line:'ちらっ。ここから もういちど 見たよ。',gesture:'quiet-look'},
        {pose:'preen',mark:null,line:at+'、羽を すいっ。',gesture:'quiet-answer'},'そっと まねする'):
  parts({pose:'left',mark:null,line:at+'、ちらっと 見たよ。',gesture:'quiet-look'},
        {pose:'right',mark:null,line:at+'、ゆっくり ふりむいたよ。',gesture:'quiet-answer'},'となりで 見る');
 if(l.profile==='water')return copied?
  parts({pose:'preen',mark:null,line:at+'、羽を すいっ。',gesture:'feather-care'},
        {pose:'left',mark:null,line:'羽のおていれから、ふりむいたよ。',gesture:'feather-answer'},'羽の まねを する'):
  parts({pose:'right',mark:null,line:'羽のおていれから、顔を 上げたよ。',gesture:'feather-look'},
        {pose:'preen',mark:null,line:'また 羽を すいっ。',gesture:'feather-care'},'羽を みる');
 if(l.profile==='social')return copied?
  parts({pose:'left',mark:'ピッ ピピッ',line:'ピッ、ピピッ。小さく あいず。',gesture:'two-call'},
        {pose:'right',mark:'ピピッ',line:'ピピッ！ あいずを かえしたよ。',gesture:'call-answer'},'ピッ、ピピッ'):
  parts({pose:'right',mark:'ピッ',line:'ピッ。ひと声 かけたよ。',gesture:'one-call'},
        {pose:'left',mark:'ピッ ピッ',line:'ピッ、ピッ。おへんじだよ。',gesture:'call-answer'},'ピッ、と かえす');
 // For young birds right is the native initial copy, so use the real left
 // frame as their new cue. Adult tilt is distinct from a right cue.
 const direction=copied&&reply.pose==='right'?'left':'right';
 return parts({pose:direction,mark:null,line:direction==='left'?'左を ちらっ。':'右を ちらっ。',gesture:'turn-look'},
       {pose:direction==='left'?'right':'left',mark:null,line:'くるっ。反対を むいたよ。',gesture:'turn-answer'},'同じ ほうを 見る');
}
function snap(l,reply,phase,revision=l.revision){
 const moment=moments(l,reply);
 const scene=phase==='cue'?moment.cue:phase==='joined'?moment.joined:phase==='rested'?
   {pose:'rest',mark:null,perched:reply.perched,location:reply.perched?'finger':'same-spot',gesture:'rest',
    line:reply.perched?'ゆびの上で、ふわっ。ひとやすみ。':'その場所で、ふわっ。ひとやすみ。'}:null;
 const token=JSON.stringify([l.identity,revision,reply.choice,phase,reply.pose,reply.perched]);
 return freeze({version:1,identity:l.identity,worldId:l.worldId,revision,birdId:l.birdId,stage:l.stage,
   profile:l.profile,firstChoice:reply.choice,firstPose:reply.pose,perched:reply.perched,
   phase,token,scene,options:phase==='cue'?[
     {id:'join',label:moment.label},{id:'rest',label:'ひとやすみ'}]:[],canStop:true});
}
function canonical(w,b,l,t,revision=l?.revision){
 if(!l||!t||t.version!==1||t.identity!==l.identity||t.worldId!==l.worldId||
    t.birdId!==l.birdId||t.stage!==l.stage||t.profile!==l.profile||t.revision!==revision||
    !choices.includes(t.firstChoice)||!phases.includes(t.phase))return null;
 const reply=source(w,b,l,t.firstChoice);
 if(!reply||t.firstPose!==reply.pose||t.perched!==reply.perched)return null;
 const expected=snap(l,reply,t.phase,revision);
 return t.token===expected.token?expected:null;
}

// The caller proves lead/reply were the first actual ordinary choice in THIS
// sheet, using its authentic rendered button & current full-snapshot read.
// 'encoreUsed' is per-sheet volatile controller state, not a save entry.
export function openHomeEncore(w,b,c,lead,reply){
 const l=live(w,b,c);
 if(!l||c.encoreUsed!==false||c.snapshotCurrent!==true||!sameSignal(lead,l.lead))return null;
 const expected=source(w,b,l,reply?.choice);
 return sameSignal(reply,expected)?snap(l,expected,'cue'):null;
}
export function currentHomeEncore(w,b,c,t){
 return c?.encoreUsed===true?canonical(w,b,live(w,b,c),t):null;
}
export function answerHomeEncore(w,b,c,t,token,action){
 const l=live(w,b,c),cur=c?.encoreUsed===true&&canonical(w,b,l,t);
 if(!cur||c.snapshotCurrent!==true||cur.token!==token||cur.phase!=='cue'||
    !['join','rest','close'].includes(action))return null;
 return snap(l,source(w,b,l,cur.firstChoice),action==='join'?'joined':action==='rest'?'rested':'closed');
}
// Only the controller's trusted same-owner normal poll may re-key a turn.
// Never treat an import, other-tab change, care action or arbitrary newer
// revision as a continuation. Recompute the old meaning before migration.
export function refreshOwnHomeEncorePoll(w,b,c,t,previousRevision){
 const l=live(w,b,c);
 if(!l||c.encoreUsed!==true||c.sameOwnerPoll!==true||!int(previousRevision)||
    l.revision<=previousRevision||t?.revision!==previousRevision)return null;
 const prev=canonical(w,b,l,t,previousRevision);
 if(!prev||prev.phase==='closed')return null;
 return snap(l,source(w,b,l,prev.firstChoice),prev.phase);
}
