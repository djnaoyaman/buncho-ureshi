// B04 — bird-led observation of already-owned toys with a photograph.
// Read only. No engine actions, time, reward, persistence, DOM or randomness.
// The controller owns the sole live turn, its generation and its actual gates.
import {TOY_DISCOVERY_TARGETS as targets} from './home-toy-discovery-targets.js';
export const TOY_DISCOVERY_IDS=Object.freeze(Object.keys(targets));
const own=(o,k)=>Object.hasOwn(o,k);
const plainId=x=>typeof x==='string'&&x.length>0&&x.length<=512;
const keyOk=x=>typeof x==='string'&&x.length>0&&x.length<=4096;
const finiteTrait=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=100;
const enough=x=>finiteTrait(x)&&x>=60;
const stages=['adult','juvenile'];
const picks=['part-1','part-2'];
const frozen=x=>{
 if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(frozen);Object.freeze(x)}
 return x;
};
const values=b=>[b.personality?.curiosity,b.personality?.sociability,b.personality?.caution];
function profile(b){
 const [curiosity,sociability,caution]=values(b);
 if(b.preference==='静かな枝'||caution>Math.max(curiosity,sociability))return 'quiet';
 if(b.preference==='探検'||curiosity>=55&&curiosity>=sociability)return 'curious';
 if(b.preference==='おしゃべり'||sociability>=55&&sociability>curiosity)return 'social';
 return 'calm';
}
function equipped(world,slot){
 const id=world.decor?.equipped?.[slot];
 if(!plainId(id)||!Array.isArray(world.decor?.inventory))return null;
 const items=world.decor.inventory.filter(i=>i?.id===id);
 return items.length===1&&items[0].slot===slot&&id===slot+'-'+items[0].color+'-'+items[0].tier?items[0]:null;
}
/**
 * gates are actual current homeToyInterest, homeFurnitureChoice (and any
 * stricter controller eligibility). The view must not construct them from
 * DOM claims. The callbacks run on EVERY open, render, answer.
 * fields alive/open/visible/tabCurrent/pending/moving are fail-closed.
 * selectedId, generation, tabKey and viewKey come from the live controller.
 */
function live(world,bird,context,gates){
 if(!world||!bird||!context||!gates||typeof gates.homeToyInterest!=='function'||
    !plainId(world.worldId)||!Number.isSafeInteger(world.revision)||world.revision<0||
    !plainId(bird.id)||!Number.isSafeInteger(bird.bornTick)||bird.bornTick<0||
    !Array.isArray(world.birds)||world.birds.filter(b=>b.id===bird.id).length!==1||
    !world.birds.includes(bird)||bird.home!=='resident'||!stages.includes(bird.stage)||
    !['white','sakura','cinnamon','silver'].includes(bird.color)||
    !values(bird).every(finiteTrait)||!enough(bird.needs?.food)||!enough(bird.needs?.energy)||
    bird.action?.kind!=='rest'||bird.action.target!==null||
    !Number.isSafeInteger(bird.action.startedTick)||bird.action.startedTick<0||
    world.field?.place!=='home'||world.field.hostId!==null||
    world.guestFriendships?.active||world.encounters?.garden?.open||
    world.encounters?.raptor?.active||world.encounters?.active||world.encounters?.queue?.length||
    context.alive!==true||context.open!==true||context.visible!==true||
    context.tabCurrent!==true||context.pending!==false||context.moving!==false||
    context.selectedId!==bird.id||![context.viewKey,context.tabKey,context.turnKey].every(keyOk))return null;
 const item=equipped(world,'toy'),perch=equipped(world,'perch');
 if(!item||!perch||!own(targets,item.id))return null;
 const interest=gates.homeToyInterest(world,bird);
 if(!interest||interest.choice!=='toy:'+item.id||
    !['watch','approach'].includes(interest.interest))return null;
 let picked=null;
 if(context.source==='noticed'){
  // A live notice from toyLookStates for this exact bird and current toy.
  if(context.noticed!==true)return null;
 }else if(context.source==='ask'){
  // Explicit child tap in the live bird sheet. Works with sound/animation
  // disabled; never labels this as a spontaneous notice.
  if(context.askOpen!==true)return null;
 }else if(context.source==='furniture'){
  if(typeof gates.homeFurnitureChoice!=='function'||!Array.isArray(context.picks)||
     context.picks.length!==2||!context.picks.every(plainId)||context.picks[0]===context.picks[1])return null;
  const selection=gates.homeFurnitureChoice(world,bird,context.picks);
  if(!selection||selection.slot!=='toy'||selection.itemId!==item.id||
     !context.picks.includes(item.id))return null;
  picked=[...context.picks];
 }else return null;
 const key=JSON.stringify(['B04',world.worldId,world.revision,bird.id,bird.bornTick,
  bird.stage,bird.color,bird.preference,...values(bird),bird.needs.food,bird.needs.energy,
  bird.action.kind,bird.action.target,bird.action.startedTick,item.id,perch.id,
  interest.interest,context.source,picked,context.viewKey,context.tabKey,context.turnKey]);
 return {key,itemId:item.id,perchId:perch.id,birdId:bird.id,stage:bird.stage,
  color:bird.color,profile:profile(bird),source:context.source,asset:targets[item.id].asset};
}
function choiceOfBird(p){
 // Deterministic and game-only, not a reward or a real-bird prediction.
 // A quiet bird looks at the second feature from farther away. Curious
 // birds start with the first; the player may end there or look elsewhere.
 return ['quiet','social'].includes(p.profile)?'part-2':'part-1';
}
function offered(seen,stage){
 if(stage==='closed')return [];
 const remaining=picks.filter(id=>!seen.includes(id));
 return [...remaining,...(!seen.length?['bird-choice']:[]),'close'];
}
function snapshot(p,history,seen,stage,reply){
 return {version:1,key:p.key,token:JSON.stringify([p.key,history]),history:[...history],
  seen:[...seen],stage,plan:{...p},reply,options:offered(seen,stage)};
}
function replay(p,history){
 if(!Array.isArray(history)||history.length>3)return null;
 let s=snapshot(p,[],[],'offer',null);
 for(const id of history){
  if(!s.options.includes(id))return null;
  if(id==='close'){s=snapshot(p,[...s.history,id],s.seen,'closed',s.reply);continue;}
  const partId=id==='bird-choice'?choiceOfBird(p):id;
  if(s.seen.includes(partId))return null;
  const seen=[...s.seen,partId];
  const response={partId,initiatedBy:id==='bird-choice'?'bird':'child',
   reaction:p.profile==='quiet'?'glance':p.profile==='social'?'call':p.profile==='curious'?'inspect':'watch',
   distance:p.profile==='quiet'?'far':p.profile==='curious'?'near':'middle'};
  s=snapshot(p,[...s.history,id],seen,seen.length===2?'finish':'observing',response);
 }
 return frozen(s);
}
export function openToyDiscovery(world,bird,context,gates){
 const p=live(world,bird,context,gates);return p?replay(p,[]):null;
}
export function currentToyDiscovery(world,bird,context,gates,turn){
 const p=live(world,bird,context,gates);
 if(!p||turn?.version!==1||turn.key!==p.key)return null;
 const s=replay(p,turn.history);
 return s&&s.token===turn.token&&s.stage===turn.stage?s:null;
}
export function advanceToyDiscovery(world,bird,context,gates,turn,expectedToken,choiceId){
 const s=currentToyDiscovery(world,bird,context,gates,turn);
 if(!s||s.token!==expectedToken||!s.options.includes(choiceId))return null;
 return replay(s.plan,[...s.history,choiceId]);
}
const textFor=(part,reply)=>{
 if(!reply)return '';
 const prefix=reply.initiatedBy==='bird'?'この子が えらんだよ。':'';
 return prefix+({
  glance:part+'を、はなれた ところから ちらっ。',
  call:part+'の ほうを むいて、ぴぴっ。',
  inspect:part+'を、ちかくの えだから じーっ。',
  watch:part+'を、ゆっくり ながめたよ。'
 })[reply.reaction];
};
// Private observation CARD geometry: not actual room coordinates or commands.
// Place native bird feet on the card's EXISTING perch strip at y=180.
// Full toy bounding box stays on one side of the bird including its name.
// Native pose uses left/right, not a mirrored photograph, tilt or peck.
function geometry(target,part,reply,photoReady,stage){
 const [W,H]=target.size,ratio=Math.min(152/H,132/W);
 const photo={x:160-W*ratio/2,y:7,width:W*ratio,height:H*ratio};
 const marker=part?{cx:photo.x+part.focus[0]*photo.width,cy:photo.y+part.focus[1]*photo.height,
  rx:part.focus[2]*photo.width,ry:part.focus[3]*photo.height}:null;
 // Side choice follows the selected feature, including nearly centred
 // features: part-1 left vantage, part-2 right vantage. On fallback the
 // actual ordered feature labels remain usable without a false marker.
 const side=part?part.focus[0]<.43?'left':part.focus[0]>.57?'right':part.id==='part-1'?'left':'right':'left';
 const off=reply?.distance==='near'?38:reply?.distance==='middle'?50:62;
 const x=side==='left'?Math.max(32,photo.x-off):Math.min(288,photo.x+photo.width+off);
 const maxWidth=stage==='juvenile'?42:54;
 return {viewBox:[0,0,320,200],photo,marker:photoReady?marker:null,
  bird:{foot:[x,180],pose:side==='left'?'right':'left',side,maxWidth,maxHeight:70},
  // Controller may show a presentation-only installed perch strip. It must
  // verify the feet meet the strip and render no bird if unattainable.
  perchY:180};
}
/** Fresh canonical render model. Photo ready only for the exact decoded file
 * and dimensions verified by its real image load handler (not a dataset).
 * On 404, do not identify the unseen material or draw a false focus ring. */
export function presentToyDiscovery(world,bird,context,gates,turn,loaded=null){
 const s=currentToyDiscovery(world,bird,context,gates,turn);
 if(!s||s.stage==='closed')return null;
 const target=targets[s.plan.itemId],ready=loaded?.ready===true&&loaded.asset===target.asset&&
  loaded.width===target.size[0]&&loaded.height===target.size[1];
 const part=s.reply?target.parts.find(x=>x.id===s.reply.partId):null;
 const names=id=>id==='close'?'おしまい':id==='bird-choice'?'この子に まかせる':
  ready?target.parts.find(p=>p.id===id).label:target.parts.find(p=>p.id===id).fallback;
 return frozen({token:s.token,birdId:s.plan.birdId,itemId:s.plan.itemId,perchId:s.plan.perchId,
  asset:target.asset,photoReady:ready,prompt:s.stage==='offer'?'どこを いっしょに みよう？':
  s.stage==='finish'?'ふたつの かたちを みたよ。':'もうひとつも みる？',
  options:s.options.map(id=>({id,label:names(id)})),
  observation:part?(ready?part.observation:part.fallback):null,
  line:part?textFor(ready?part.observation:part.fallback,s.reply):'',
  reaction:s.reply?.reaction??null,distance:s.reply?.distance??null,
  initiatedBy:s.reply?.initiatedBy??null,
  layout:geometry(target,part,s.reply,ready,s.plan.stage),
  // Always available as a normal exit before/after either observation.
  canStop:true});
}

/** Convert an EXISTING atlas frame into a foot-anchored card crop without
 * assuming its feet are centred. Render the original clip polygon at this
 * scale. Reject malformed/unavailable frames (text-only is still usable).
 * This never modifies the source image, the live-room pose or an atlas. */
export function fitToyDiscoveryFrame(layout,pose,frame){
 const b=layout?.bird;
 if(!b||pose!==b.pose||!['left','right'].includes(pose)||
    !Array.isArray(frame?.crop)||frame.crop.length!==4||
    !Array.isArray(frame.foot)||frame.foot.length!==2||
    ![...frame.crop,...frame.foot].every(Number.isFinite))return null;
 const [sx,sy,w,h]=frame.crop,[fx,fy]=frame.foot,[x,y]=b.foot;
 const px=fx-sx,py=fy-sy;
 if(w<=0||h<=0||px<0||px>w||py<=0||py>h)return null;
 const scale=Math.min(b.maxWidth/(2*Math.max(px,w-px)),b.maxHeight/py,
  (layout.viewBox[3]-y-1)/Math.max(.001,h-py));
 const box={x:x-scale*px,y:y-scale*py,width:w*scale,height:h*scale};
 if(!(scale>0)||box.x<0||box.y<0||box.x+box.width>layout.viewBox[2]||box.y+box.height>layout.viewBox[3]||
    (b.side==='left'?box.x+box.width>=layout.photo.x:box.x<=layout.photo.x+layout.photo.width))return null;
 return frozen({scale,box,foot:[x,y],pose});
}
