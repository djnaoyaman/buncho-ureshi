// B05. Extend the existing toy-sky-lovely ladder panel, not a new game mode.
// Display-only decision; never reads clock/DOM/storage or writes world state.
export const LADDER_CHOICE_ID='toy-sky-lovely';
export const LADDER_PHOTO='ladder-v6.webp';
const stages=['adult','juvenile'],colors=['white','sakura','cinnamon','silver'];
const validKey=x=>typeof x==='string'&&x.length>0&&x.length<=4096;
const val=x=>Number.isFinite(x)&&x>=0&&x<=100;
const integer=x=>Number.isSafeInteger(x)&&x>=0;
const traits=b=>[b.personality?.curiosity,b.personality?.sociability,b.personality?.caution];
const freeze=x=>{
 if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}
 return x;
};
function mood(b){
 const [curiosity,sociability,caution]=traits(b);
 if(caution>Math.max(curiosity,sociability)||b.preference==='静かな枝')return 'quiet';
 if(b.preference==='探検'||curiosity>=55&&curiosity>=sociability)return 'curious';
 if(b.preference==='おしゃべり'||sociability>=55&&sociability>curiosity)return 'social';
 return 'calm';
}
function owned(w,slot){
 const id=w.decor?.equipped?.[slot];
 if(!validKey(id)||!Array.isArray(w.decor?.inventory))return null;
 const items=w.decor.inventory.filter(i=>i?.id===id);
 return items.length===1&&items[0].slot===slot&&id===slot+'-'+items[0].color+'-'+items[0].tier?id:null;
}
// Native context must be derived from homeLadderContext/currentHome view,
// not untrusted button attributes. tabKey identifies a verified live view
// generation, NOT merely a timestamp or a bird name. No implicit defaults.
function live(w,b,c){
 if(!w||!b||!c||c.nativeReady!==true||c.alive!==true||c.visible!==true||
    c.tabCurrent!==true||c.pending!==false||c.moving!==false||
    c.panel!=='garden'||c.sheetOpen!==true||c.selectedId!==b.id||
    ![c.viewKey,c.turnKey,c.tabKey,w.worldId,b.id].every(validKey)||
    !integer(w.revision)||!integer(b.bornTick)||!integer(b.action?.startedTick)||
    !Array.isArray(w.birds)||w.birds.filter(x=>x?.id===b.id).length!==1||
    !w.birds.includes(b)||b.home!=='resident'||!stages.includes(b.stage)||
    !colors.includes(b.color)||typeof b.preference!=='string'||!traits(b).every(val)||
    ![b.needs?.food,b.needs?.energy].every(x=>val(x)&&x>=60)||
    typeof b.action?.kind!=='string'||b.action.kind==='nest'||
    w.field?.place!=='home'||w.field.hostId!==null||w.guestFriendships?.active||
    w.encounters?.garden?.open||w.encounters?.raptor?.active||
    w.encounters?.active||w.encounters?.queue?.length||
    !Array.isArray(w.lifecycle?.birds))return null;
 const status=w.lifecycle.birds.filter(x=>x?.birdId===b.id);
 if(status.length!==1||status[0].death||status[0].condition)return null;
 if(w.lifecycle.birds.some(x=>x.condition&&w.birds.some(a=>a.id===x.birdId&&a.home==='resident')))return null;
 const id=owned(w,'toy'),perch=owned(w,'perch');
 if(id!==LADDER_CHOICE_ID||!perch)return null;
 const identity=JSON.stringify(['B05',w.worldId,b.id,b.bornTick,b.stage,b.color,b.preference,
   ...traits(b),b.needs.food,b.needs.energy,b.action.kind,b.action.target,b.action.startedTick,
   id,perch,c.viewKey,c.turnKey,c.tabKey]);
 return {identity,key:JSON.stringify([identity,w.revision]),revision:w.revision,birdId:b.id,
   itemId:id,perchId:perch,profile:mood(b),stage:b.stage};
}
const poses=['left','right','tilt','preen','rest'];
const startFrame={step:0,pose:'right',settled:false,reply:'下の 段に ちょこん。'};
function choices(f,selfUsed,closed){
 if(closed)return [];
 return [{id:'invite',label:'一段 さそってみる'},{id:'wait',label:'そっと まつ'},
   ...(f.step>0?[{id:'down',label:'下の 段も みてみる？'}]:[]),
   ...(!selfUsed?[{id:'bird-choice',label:'この子に まかせる'}]:[]),
   {id:'close',label:'おしまい'}];
}
const validFrame=f=>f&&integer(f.step)&&f.step<=2&&poses.includes(f.pose)&&
 typeof f.settled==='boolean'&&typeof f.reply==='string'&&f.reply.length<=120;
function snap(l,f,seq,selfUsed,closed){
 const frame={step:f.step,pose:f.pose,settled:f.settled,reply:f.reply};
 return freeze({version:1,key:l.key,identity:l.identity,revision:l.revision,
   token:JSON.stringify([l.key,seq,frame,selfUsed,closed]),seq,birdId:l.birdId,
   itemId:l.itemId,perchId:l.perchId,profile:l.profile,stage:l.stage,
   frame,selfUsed,closed,options:choices(frame,selfUsed,closed),canStop:true});
}
export function openLadderChoice(w,b,c){
 const l=live(w,b,c);return l?snap(l,startFrame,0,false,false):null;
}
// Controller owns precisely ONE current returned state and replaces it
// atomically. Never deserialize a turn from storage / DOM; old state refs
// are not authorization. This validates the exact present context.
function canonical(l,t){
 if(!l||t?.version!==1||t.key!==l.key||t.identity!==l.identity||t.revision!==l.revision||
    t.birdId!==l.birdId||t.itemId!==l.itemId||t.perchId!==l.perchId||
    t.profile!==l.profile||t.stage!==l.stage||!integer(t.seq)||!validFrame(t.frame)||
    typeof t.selfUsed!=='boolean'||typeof t.closed!=='boolean')return null;
 const s=snap(l,t.frame,t.seq,t.selfUsed,t.closed);
 return s.token===t.token?s:null;
}
export function currentLadderChoice(w,b,c,t){return canonical(live(w,b,c),t);}
export function advanceLadderChoice(w,b,c,t,expected,action){
 const l=live(w,b,c),s=canonical(l,t);
 if(!s||s.closed||s.token!==expected||s.seq===Number.MAX_SAFE_INTEGER||
    !s.options.some(o=>o.id===action))return null;
 const f={...s.frame},quiet=s.profile==='quiet';
 const glance=s.stage==='juvenile'?'left':'tilt';
 let selfUsed=s.selfUsed;
 if(action==='close')return snap(l,f,s.seq+1,selfUsed,true);
 if(action==='wait'){
   // Existing wait semantics. Never accumulates trust, points or odds.
   f.settled=true;f.pose=quiet||f.step>0?'preen':'tilt';
   f.reply=f.pose==='preen'?'ここで のんびり 羽づくろい。':'うえの 段を のぞいてるよ。';
 }else if(action==='invite'){
   // Preserve native upper-step invitation, including refusal and top.
   if(f.step===2){f.pose='tilt';f.reply='この 段から ながめてるよ。';}
   else if(quiet&&!f.settled){f.pose='tilt';f.reply='いまは ここが いいみたい。';}
   else {f.step++;f.pose='right';f.reply='ぴょん！ 一段 うえへ。';}
   f.settled=false;
 }else if(action==='down'){
   // New: returning is just as meaningful as exploring upward.
   if(quiet&&!f.settled){f.pose=glance;f.reply='ちらっ。いまは この 段で ながめるね。';}
   else {f.step--;f.pose='left';f.reply='ぴょん。一段 したへ。';}
   f.settled=false;
 }else if(action==='bird-choice'){
   // New: one bird-led decision per opened panel. Explicit no-move paths
   // are complete reactions, not failed attempts. No repeat pressure.
   selfUsed=true;
   if(quiet){
     const willing=f.settled&&Math.min(b.needs.food,b.needs.energy)>=75&&
       Math.max(b.personality.curiosity,b.personality.sociability)>=25;
     if(willing){
       const dir=f.step===0?1:-1;f.step+=dir;f.pose=dir===1?'right':'left';
       f.reply=dir===1?'ぴょん。自分から うえの 段へ。':'ぴょん。自分から したの 段へ。';
     }else {f.pose='preen';f.reply='ここで いっしょに ひとやすみ。';}
   }else if(s.profile==='curious'){
     const dir=f.step===2?-1:1;f.step+=dir;f.pose=dir===1?'right':'left';
     f.reply=dir===1?'ぴょん。自分から うえの 段へ。':'ぴょん。気になる したの 段へ。';
   }else if(s.profile==='social'){
     f.pose='left';f.reply='ぴぴっ。この 段から こっちを 見たよ。';
   }else {f.pose='rest';f.reply='ふわっ。ここで ゆっくり すごすね。';}
   f.settled=false;
 }else return null;
 return snap(l,f,s.seq+1,selfUsed,false);
}
// Use ONLY on the controller's own successfully committed poll, after it
// proves identical world, tab, view and no intervening mutation/import.
// Never on an external storage event. Identity covers every reply input;
// unchanged revision is not a poll; changes to readiness invalidate.
export function refreshOwnLadderPoll(w,b,c,t,previousRevision){
 const l=live(w,b,c);
 if(!l||c.sameOwnerPoll!==true||!integer(previousRevision)||l.revision<=previousRevision||
    t?.identity!==l.identity||t.revision!==previousRevision)return null;
 const prior=canonical({...l,key:JSON.stringify([l.identity,previousRevision]),revision:previousRevision},t);
 return prior&&!prior.closed?snap(l,prior.frame,prior.seq,prior.selfUsed,false):null;
}
