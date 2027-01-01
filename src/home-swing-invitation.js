// B03. Optional, read-only invitation before the existing home swing play.
// The bird answers; no care action, save, clock, RNG, or reward is involved.
// This does not replace photo assets, seat geometry, or shop/diary trials.
import {homeSignal} from './home-care-response.js';
import {lifeStatus} from './life-care.js';

const forms=Object.freeze({
 'swing-mint-cozy':'arch-swing-v2.webp',
 'swing-rose-cozy':'lantern-swing-v6.webp',
 'swing-lemon-cozy':'sunset-swing-v6.webp',
 'swing-lavender-cozy':'wicker-swing-v6.webp',
 'swing-peach-cozy':'berry-swing-v6.webp',
 'swing-cream-cozy':'swing-cream-cozy-v9.webp',
 'swing-aqua-cozy':'swing-aqua-cozy-v9.webp'
});
export const SWING_INVITATION_IDS=Object.freeze(Object.keys(forms));
// swing-sky-cozy intentionally belongs to the existing dew/window play.
const options=Object.freeze([
 Object.freeze({id:'invite',label:'のってみる？'}),
 Object.freeze({id:'watch',label:'ここから みてみる'})
]);
const properties=b=>[b.personality?.curiosity,b.personality?.sociability,b.personality?.caution];
const goodKey=k=>typeof k==='string'&&k.length>0&&k.length<=4096;
function mood(b){
 const [curiosity,sociability,caution]=properties(b);
 if(b.preference==='静かな枝'||caution>Math.max(curiosity,sociability))return 'quiet';
 if(b.preference==='探検'||curiosity>=55&&curiosity>=sociability)return 'curious';
 if(b.preference==='おしゃべり'||sociability>=55&&sociability>curiosity)return 'social';
 return 'calm';
}
function owned(world,slot){
 const id=world.decor?.equipped?.[slot],items=world.decor?.inventory?.filter(i=>i.id===id);
 return typeof id==='string'&&items?.length===1&&items[0].slot===slot&&
  id===slot+'-'+items[0].color+'-'+items[0].tier?id:null;
}
/**
 * viewKey: trusted generation of an actual home-swing sheet, including cast
 * identity and phase, never from a button or from the save.
 * At swap, the controller makes the actual eligible watcher the invited bird.
 * It still verifies selected lead, watcher and current cast before calling.
 */
export function startSwingInvitation(world,bird,context){
 if(!world||!bird||!context||!goodKey(context.viewKey)||
    !['initial','swap'].includes(context.phase)||world.field?.place!=='home'||
    world.field.hostId!==null||world.guestFriendships?.active||
    world.encounters?.garden?.open||world.encounters?.raptor?.active||
    world.encounters?.active||world.encounters?.queue?.length||
    !world.birds?.includes(bird)||bird.home!=='resident'||
    !['adult','juvenile'].includes(bird.stage)||!properties(bird).every(x=>Number.isFinite(x)&&x>=0&&x<=100)||
    ![bird.needs?.food,bird.needs?.energy].every(x=>Number.isFinite(x)&&x>=60&&x<=100)||
    !homeSignal(world,bird))return null;
 const itemId=owned(world,'swing'),perchId=owned(world,'perch'),paperId=owned(world,'paper');
 if(!itemId||!Object.hasOwn(forms,itemId)||!perchId||!paperId)return null;
 const profile=mood(bird);
 const key=JSON.stringify(['B03',world.worldId,world.revision,bird.id,bird.bornTick,bird.stage,bird.color,bird.preference,
  ...properties(bird),bird.needs.food,bird.needs.energy,bird.action.kind,bird.action.target,bird.action.startedTick,
  itemId,perchId,paperId,context.phase,context.viewKey]);
 return {key,itemId,perchId,paperId,asset:forms[itemId],birdId:bird.id,stage:bird.stage,
  phase:context.phase,profile,initial:{position:'perch',pose:'left',angle:0},
  prompt:'ブランコ、どうする？',options:options.map(o=>({...o})),canStop:true};
}
export function answerSwingInvitation(world,bird,context,expectedKey,choiceId){
 const plan=startSwingInvitation(world,bird,context);
 if(!plan||plan.key!==expectedKey||!options.some(o=>o.id===choiceId))return null;
 const invite=choiceId==='invite',profile=plan.profile,young=plan.stage==='juvenile';
 // The cautious child may decline even the invitation to board. Being near
 // is already a whole turn; do not present another pressure-to-board option.
 // If the bird boards, the existing swing controller can offer rocking, but
 // nothing rocks from answering this invitation alone.
 const ride=invite&&profile!=='quiet';
 let pose,line,signal;
 if(ride){
  pose=profile==='calm'?'rest':profile==='curious'?(young?'left':'tilt'):'right';
  signal=profile==='social'?'call':'seat';
  line=profile==='social'?'ぴぴっ。自分から ブランコへ。':
   profile==='curious'?'ぴょん。自分から ブランコへ。':'ちょこん。止まった ブランコに のったよ。';
 }else if(invite){pose='left';signal='look';line='ちらっ。いまは えだから みるね。';}
 else if(profile==='quiet'){pose='rest';signal='rest';line='ふわっ。えだで ひとやすみ。';}
 else if(profile==='curious'){pose=young?'left':'tilt';signal='look';line='じーっ。ブランコの ほうを ながめたよ。';}
 else if(profile==='social'){pose='left';signal='call';line='ブランコの ほうへ、小さく ぴぴっ。';}
 else {pose='preen';signal='rest';line='そばで 羽を ゆっくり ととのえたよ。';}
 return {key:plan.key,itemId:plan.itemId,birdId:plan.birdId,phase:plan.phase,choiceId,
  profile,position:ride?'swing-seat':'perch',pose,signal,line,angle:0,
  gaze:!ride&&['left','tilt'].includes(pose)?'left':null,
  // This says only that the bird has voluntarily boarded. A separate native
  // start tap controls motion and keeps the existing safety/cast checks.
  canRock:ride,canStop:true,next:ride?'existing-swing':'finish'};
}

// B03-R2: the native controller owns exactly one current in-memory turn.
// The legacy two-choice helpers above remain unchanged. Use the following
// complete turn API (not the unsequenced helpers) for live B03 interaction.
const liveOption=(id,label)=>({id,label});
const terminalStages=['closed','handoff'];
const freezeTurn=value=>{
 if(value&&typeof value==='object'&&!Object.isFrozen(value)){
  Object.values(value).forEach(freezeTurn);Object.freeze(value);
 }
 return value;
};
function readyCastBird(world,id){
 const matches=world.birds.filter(x=>x.id===id),b=matches.length===1?matches[0]:null;
 const life=lifeStatus(world,b);
 return b&&!life?.death&&!life?.condition&&b.home==='resident'&&['adult','juvenile'].includes(b.stage)&&
  b.action?.kind!=='nest'&&[b.needs?.food,b.needs?.energy].every(x=>Number.isFinite(x)&&x>=60&&x<=100)?b:null;
}
function castSignature(b){
 return b?[b.id,b.bornTick,b.stage,b.color,b.preference,...properties(b),b.needs.food,b.needs.energy,
  b.action.kind,b.action.target,b.action.startedTick]:null;
}
function livePlan(world,bird,context){
 // These booleans are deliberately strict: missing live guard = reject.
 // tabCurrent represents the controller's verified storage/view generation,
 // not a claim of owning the only open browser tab.
 if(!context||context.alive!==true||context.visible!==true||context.tabCurrent!==true||
    context.pending!==false||context.moving!==false||!goodKey(context.turnKey)||
    !goodKey(context.tabKey)||!goodKey(context.castKey)||!goodKey(context.viewKey))return null;
 const plan=startSwingInvitation(world,bird,context);
 if(!plan)return null;
 const rider=readyCastBird(world,context.riderId);
 if(!rider||context.watcherId===undefined)return null;
 const watcher=context.watcherId===null?null:readyCastBird(world,context.watcherId);
 if(context.watcherId!==null&&!watcher||watcher===rider||
    ![rider.id,watcher?.id].includes(context.selectedId)||typeof context.selectedId!=='string')return null;
 if(context.phase==='initial'&&(rider!==bird||context.selectedId!==bird.id)||
    context.phase==='swap'&&watcher!==bird)return null;
 // This captures the actual eligible cast before a new invitation.
 const key=JSON.stringify(['B03-R2',plan.key,context.turnKey,context.tabKey,context.castKey,
  context.selectedId,castSignature(rider),castSignature(watcher)]);
 return {plan,key,cast:{riderId:rider.id,watcherId:watcher?.id??null}};
}
function ownResponse(plan,choiceId,position,pose,signal,line){
 const ride=position==='swing-seat';
 return {key:plan.key,itemId:plan.itemId,birdId:plan.birdId,phase:plan.phase,choiceId,
  profile:plan.profile,position,pose,signal,line,angle:0,
  gaze:!ride&&pose==='left'?'left':null,canRock:ride,canStop:true,
  next:ride?'existing-swing':'finish'};
}
function replyOptions(stage,profile){
 if(stage==='offer')return [
  ...options.map(o=>({...o})),
  ...(profile==='quiet'?[liveOption('gentle','そっと いっしょに すごす')]:[]),
  liveOption('close','おしまい')];
 if(stage==='gentle')return [liveOption('wait','そばで 見まもる'),liveOption('rest','えだで ひとやすみ'),liveOption('close','おしまい')];
 if(stage==='boarded')return [liveOption('rock','ゆらす'),liveOption('close','おしまい')];
 if(stage==='finish')return [liveOption('close','おしまい')];
 return [];
}
function snapshot(live,history,stage,reply=null){
 const p=live.plan,boarded=['boarded','handoff'].includes(stage);
 const nativeCast=boarded?{
  riderId:p.birdId,watcherId:p.phase==='swap'?live.cast.riderId:live.cast.watcherId,
  // Do not mutate the native cast while previewing the seated, stopped bird.
  toggleSwap:p.phase==='swap',angle:0,rocking:false,pose:reply.pose
 }:null;
 return {version:2,key:live.key,token:JSON.stringify([live.key,history]),history:[...history],stage,
  birdId:p.birdId,itemId:p.itemId,phase:p.phase,profile:p.profile,plan:p,
  cast:{...live.cast},reply,nativeCast,angle:0,rocking:false,
  // Native start is only authorized by the next explicit user choice.
  nativeAction:stage==='handoff'?'start':null,options:replyOptions(stage,p.profile)};
}
function replay(world,bird,context,live,history){
 if(!Array.isArray(history)||history.length>3)return null;
 const p=live.plan;let state=snapshot(live,[],'offer');
 for(const choice of history){
  if(!state.options.some(o=>o.id===choice))return null;
  const path=[...state.history,choice];
  if(choice==='close')state=snapshot(live,path,'closed');
  else if(choice==='invite'||choice==='watch'){
   const reply=answerSwingInvitation(world,bird,context,p.key,choice);
   if(!reply)return null;
   state=snapshot(live,path,reply.canRock?'boarded':'finish',reply);
  }else if(choice==='gentle'){
   // Reuse the real resting bird's existing gentle "stay" signal, not
   // a simulated pet receipt, trust point, reward, or relationship write.
   const calm=homeSignal(world,bird,'stay');
   if(!calm)return null;
   const reply=ownResponse(p,'gentle','perch',calm.pose,'rest',
    'ゆっくり 羽のおていれ。そっと いっしょに すごしたよ。');
   state=snapshot(live,path,'gentle',reply);
  }else if(choice==='wait'){
   // One voluntary opportunity. Neither repetitions nor elapsed time
   // accumulate willingness. Even after gentle contact a very cautious
   // or less-rested bird may prefer its branch. Criteria are game-only.
   const willing=Math.min(bird.needs.food,bird.needs.energy)>=75&&
    Math.max(bird.personality.curiosity,bird.personality.sociability)>=25;
   const reply=willing
    ?ownResponse(p,'wait','swing-seat','rest','seat','ぴょん。自分から ブランコに のったよ。')
    :ownResponse(p,'wait','perch','left','look','ちらっ。ここから ブランコを ながめたよ。');
   state=snapshot(live,path,willing?'boarded':'finish',reply);
  }else if(choice==='rest'){
   state=snapshot(live,path,'finish',ownResponse(p,'rest','perch','rest','rest','ふわっ。えだで いっしょに ひとやすみ。'));
  }else if(choice==='rock'){
   // This is a permission for a separate, checked native start, not motion.
   state=snapshot(live,path,'handoff',state.reply);
  }else return null;
 }
 return freezeTurn(state);
}
/** turnKey must be a fresh controller generation for each real new invitation.
 * Controller keeps ONLY the current returned frozen state, atomically replaces
 * it before rendering/handing off, and discards it on invalidation. Pure code
 * cannot prevent malicious replay of an old state by an untrusted caller. */
export function openSwingTurn(world,bird,context){
 const live=livePlan(world,bird,context);
 return live?replay(world,bird,context,live,[]):null;
}
export function currentSwingTurn(world,bird,context,turn){
 const live=livePlan(world,bird,context);
 if(!live||turn?.version!==2||turn.key!==live.key)return null;
 const current=replay(world,bird,context,live,turn.history);
 // Render and authorize from canonical replay, not caller-supplied replies.
 if(!current||current.token!==turn.token||current.stage!==turn.stage)return null;
 return current;
}
export function advanceSwingTurn(world,bird,context,turn,expectedToken,choiceId){
 const current=currentSwingTurn(world,bird,context,turn);
 if(!current||current.token!==expectedToken||terminalStages.includes(current.stage)||
    !current.options.some(o=>o.id===choiceId))return null;
 return replay(world,bird,context,livePlan(world,bird,context),[...current.history,choiceId]);
}
