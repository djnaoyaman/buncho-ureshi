// B01 — display-only observation of four EXISTING cozy toys.
// No save, clock, economy, randomness, action or DOM calls. Inputs are live
// world/bird and trusted ephemeral view context, not DOM dataset claims.
import {homeFurnitureChoice,homeToyInterest} from './home-care-response.js';

const deepFreeze=value=>{
 if(value&&typeof value==='object'&&!Object.isFrozen(value)){
  Object.values(value).forEach(deepFreeze);Object.freeze(value);
 }
 return value;
};
const toys=deepFreeze({
 'toy-lemon-cozy':{
  color:'lemon',asset:'flower-mobile-v7.webp',title:'花と 木玉',prompt:'どこを いっしょに 見よう？',
  options:[
   {id:'flower',label:'上の お花',part:'花の かたち',focus:[.50,.49,.49,.25],
    replies:{
     curious:['inspect','near','tilt','花びらの まんなかを のぞいたよ。'],
     social:['call','side','right','お花の ほうを むいて、ぴぴっ。'],
     calm:['watch','side','right','まるい 花びらを ながめたよ。'],
     quiet:['watch','perch','left','はなれた ところから、お花を ちらっ。']}},
   {id:'bead',label:'下の 木玉',part:'木玉の まるさ',focus:[.50,.86,.25,.11],
    replies:{
     curious:['inspect','lower','peck','下の まあるい 木玉を のぞいた。'],
     social:['watch','lower','left','木玉の ほうへ ふりむいた。'],
     calm:['settle','perch','preen','木玉を 見てから 羽を すいっ。'],
     quiet:['settle','perch','rest','木玉を そっと ながめて、まんまる。']}}
  ]},
 'toy-lavender-cozy':{
  color:'lavender',asset:'loops-mobile-v7.webp',title:'輪っかの モビール',prompt:'輪っかの どんな ところを 見よう？',
  options:[
   {id:'hole',label:'輪っかの なか',part:'輪の なかの 空間',focus:[.50,.82,.18,.14],
    replies:{
     curious:['inspect','lower','tilt','下の 輪っかの なかを のぞいた。'],
     social:['call','side','right','輪っかの ほうへ、ぴぴっ。'],
     calm:['watch','side','left','輪の なかを じーっと 見た。'],
     quiet:['watch','perch','right','ここから 輪の かたちを 見てるよ。']}},
   {id:'whole',label:'みっつの 輪っか',part:'三つの 輪の 並び',focus:[.50,.74,.46,.25],
    replies:{
     curious:['watch','side','right','三つの 輪を 見くらべて くるっ。'],
     social:['watch','side','left','輪を ひとつずつ 見てるみたい。'],
     calm:['settle','perch','rest','三つの 輪を ながめて ひとやすみ。'],
     quiet:['settle','perch','preen','遠くで そっと 羽を ととのえた。']}}
  ]},
 'toy-cream-cozy':{
  color:'cream',asset:'blocks-mobile-v7.webp',title:'積み木の 飾り',prompt:'積み木の どこが おもしろいかな？',
  options:[
   {id:'corner',label:'まるい かど',part:'上の 積み木の 角',focus:[.15,.27,.14,.05],
    replies:{
     curious:['inspect','near','tilt','上の 積み木の まるい かどを のぞいた。'],
     social:['call','side','right','積み木に むかって 小さく ぴっ。'],
     calm:['watch','side','right','かどの かたちを じっと 見た。'],
     quiet:['watch','perch','left','ここから 積み木を ちらっ。']}},
   {id:'grain',label:'木の すじ',part:'下の 積み木の 木目',focus:[.52,.79,.35,.073],
    replies:{
     curious:['inspect','lower','peck','下の 積み木の 木の すじを のぞいた。'],
     social:['watch','lower','left','下の 積み木へ くるっと ふりむいた。'],
     calm:['watch','lower','left','木の もようを ゆっくり ながめた。'],
     quiet:['settle','perch','rest','木の もようを 遠くから じーっ。']}}
  ]},
 'toy-aqua-cozy':{
  color:'aqua',asset:'rattan-mobile-v7.webp',title:'編み玉の 飾り',prompt:'編み玉の どこを 見てみる？',
  options:[
   {id:'weave',label:'あみ目の もよう',part:'上の 玉の あみ目',focus:[.50,.40,.43,.13],
    replies:{
     curious:['inspect','near','tilt','あみ目の かさなりを のぞいた。'],
     social:['call','side','right','あみ目に ふりむいて、ぴぴっ。'],
     calm:['watch','side','right','あみ目を そっと ながめた。'],
     quiet:['watch','perch','left','はなれた ところから あみ目を 見た。']}},
   {id:'two',label:'ふたつの 編み玉',part:'上下の 玉の 並び',focus:[.50,.59,.46,.34],
    replies:{
     curious:['watch','lower','left','上の 玉と 下の 玉を 見くらべた。'],
     social:['call','lower','left','下の 玉の ほうへ 小さく ぴぴっ。'],
     calm:['settle','perch','preen','ふたつの 玉を 見ながら 羽を すいっ。'],
     quiet:['settle','perch','rest','ふたつの 玉を 見て、そばで ひとやすみ。']}}
  ]}
});
export const TOY_OBSERVATION_IDS=Object.freeze(Object.keys(toys));
const own=(object,key)=>Object.hasOwn(object,key);
const traits=b=>{
 const {caution,curiosity,sociability}=b.personality;
 if(b.preference==='静かな枝'||caution>Math.max(curiosity,sociability))return 'quiet';
 if(b.preference==='探検'||curiosity>=55&&curiosity>=sociability)return 'curious';
 if(b.preference==='おしゃべり'||sociability>=55&&sociability>curiosity)return 'social';
 return 'calm';
};
const toPose=(bird,pose)=>bird.stage==='juvenile'&&pose==='tilt'?'right':pose;
// The existing photo is on the RIGHT of the bird. Move only presentation
// seats closer; keep the cautious perch at the same point for each choice. All attentive poses face it.
const seats=deepFreeze({near:[.39,.48],side:[.30,.64],lower:[.40,.80],perch:[.18,.81]});
// A call can come from farther away; only inspection takes the closest
// vantage. A cautious bird stays at the same perch even if a toy is chosen.
function displayPosition(kind,seat,itemId){
 const [x,y]=seats[seat];
 // The larger lavender photo has side rings in front of the bottom ring.
 // Leave a clear gap; don't look like a peck at the wrong ring.
 if(itemId==='toy-lavender-cozy'&&seat==='lower'&&kind==='inspect')return [.34,.83];
 if(seat==='lower'&&kind==='call')return [.32,.76];
 if(seat==='lower'&&kind==='watch')return [.37,.80];
 if(seat==='side'&&kind==='call')return [.28,y];
 return [x,y];
}
const validView=x=>typeof x==='string'&&x.length>0&&x.length<=4096;
/** source 'furniture': use the real existing two-item choice.  'noticed':
 * use a TRUE notice from the live toyLookStates controller, not an attribute.
 * viewKey is a controller-generated view/generation key, never persisted. */
export function startToyObservation(world,bird,context){
 if(!world||!bird||!context||!validView(context.viewKey)||
    !world.birds?.includes(bird)||bird.home!=='resident'||
    world.field?.place!=='home'||world.encounters?.garden?.open||
    world.encounters?.raptor?.active||world.encounters?.active||world.encounters?.queue?.length)return null;
 const itemId=world.decor?.equipped?.toy;
 if(!own(toys,itemId))return null;
 const toy=toys[itemId];
 const item=world.decor.inventory.find(i=>i.id===itemId&&i.slot==='toy'&&i.color===toy.color&&i.tier==='cozy');
 if(!item||!homeToyInterest(world,bird))return null;
 let picks=null;
 if(context.source==='furniture'){
  if(!Array.isArray(context.picks)||context.picks.length!==2)return null;
  const selected=homeFurnitureChoice(world,bird,context.picks);
  if(selected?.slot!=='toy'||selected.itemId!==itemId)return null;
  picks=[...context.picks];
 }else if(context.source!=='noticed'||context.noticed!==true)return null;
 const profile=traits(bird);
 const key=JSON.stringify(['B01',world.worldId,world.revision,bird.id,bird.bornTick,bird.stage,bird.color,
   bird.preference,bird.personality.caution,bird.personality.curiosity,bird.personality.sociability,
   bird.needs.food,bird.needs.energy,bird.action.kind,bird.action.target,bird.action.startedTick,
   itemId,context.source,picks,context.viewKey]);
 const options=toy.options.map(({id,label,part})=>({id,label,part}));
 return {key,itemId,birdId:bird.id,source:context.source,profile,asset:toy.asset,title:toy.title,prompt:toy.prompt,options,
  initial:{seat:profile==='quiet'?'perch':'side',position:[...seats[profile==='quiet'?'perch':'side']],pose:profile==='quiet'?'rest':'right'},
  canStop:true};
}
/** Recompute the live offer on EVERY click. A previous view, changed revision,
 * stale resident, replaced toy or fabricated option never yields a reply. */
export function answerToyObservation(world,bird,context,expectedKey,choiceId){
 const plan=startToyObservation(world,bird,context);
 if(!plan||plan.key!==expectedKey||typeof choiceId!=='string')return null;
 const toy=toys[plan.itemId],choice=toy.options.find(o=>o.id===choiceId);
 if(!choice)return null;
 const [kind,seat,pose,line]=choice.replies[plan.profile];
 return {key:plan.key,itemId:plan.itemId,birdId:plan.birdId,choiceId,kind,seat,position:displayPosition(kind,seat,plan.itemId),
  pose:kind==='settle'?toPose(bird,pose):'right',line,observation:choice.part,
  // [centerX, centerY, radiusX, radiusY], normalized to decoded PHOTO bounds,
  // not the outer SVG. Fallback art must use the semantic 'observation' label.
  photoFocus:[...choice.focus],
  next:plan.options.filter(o=>o.id!==choiceId),canRepeat:true,canStop:true};
}
