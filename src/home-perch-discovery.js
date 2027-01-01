// B02. Read-only exploration of existing *cozy* perches, not a real-world
// animal care guide or a saved bird movement. No new item or reward.
import {homeSignal,homeFurnitureChoice} from './home-care-response.js';

const freeze=v=>{if(v&&typeof v==='object'&&!Object.isFrozen(v)){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
// All coordinates refer to the ORIGINAL transparent WebP canvas. feet are
// on visually inspected wood/rope surfaces, not metal, not an SVG outer box.
// Each target is a point on the indicated part, not a commanded landing.
const perches=freeze({
 'perch-rose-cozy':{asset:'fork-perch-v4.webp',size:[512,136],title:'二またの えだ',stay:[.48,.059],options:[
  {id:'straight',label:'まっすぐの えだ',focus:[.18,.14],near:[.34,.066],social:[.41,.059],detail:'まっすぐの えだ'},
  {id:'fork',label:'わかれた えだ',focus:[.77,.91],near:[.63,.75],social:[.60,.066],detail:'わかれた えだ'}
 ]},
 'perch-sky-cozy':{asset:'step-perch-v6.webp',size:[439,277],title:'だんだん枝',stay:[.45,.762],options:[
  {id:'low',label:'下の えだ',focus:[.15,.88],near:[.32,.773],social:[.38,.765],detail:'下の えだ'},
  {id:'high',label:'上の えだ',focus:[.78,.13],near:[.60,.047],social:[.54,.758],detail:'上の えだ'}
 ]},
 'perch-lemon-cozy':{asset:'rope-perch-v7.webp',size:[480,74],title:'あみロープ',stay:[.50,.23],options:[
  {id:'weave',label:'あみ目の もよう',focus:[.18,.52],near:[.34,.243],social:[.41,.243],detail:'あみ目'},
  {id:'end',label:'ロープの はし',focus:[.86,.55],near:[.69,.243],social:[.59,.243],detail:'ロープの はし'}
 ]},
 'perch-lavender-cozy':{asset:'rest-shelf-v3.webp',size:[512,200],title:'くつろぎ棚',stay:[.48,.115],options:[
  {id:'rail',label:'まるい えだ',focus:[.21,.17],near:[.36,.115],social:[.41,.115],detail:'まるい えだ'},
  {id:'shelf',label:'ひろい 木の 棚',focus:[.80,.66],near:[.63,.66],social:[.60,.115],detail:'木の 棚'}
 ]},
 'perch-peach-cozy':{asset:'ladder-perch-v7.webp',size:[480,216],title:'はしご付き枝',stay:[.48,.785],options:[
  {id:'base',label:'下の ふとい えだ',focus:[.18,.86],near:[.32,.785],social:[.39,.787],detail:'下の えだ'},
  {id:'rung',label:'はしごの 上',focus:[.68,.27],near:[.52,.236],social:[.59,.773],detail:'はしごの 上'}
 ]},
 'perch-cream-cozy':{asset:'arch-perch-v7.webp',size:[480,188],title:'アーチの えだ',stay:[.49,.745],options:[
  {id:'arch',label:'まるい アーチ',focus:[.25,.24],near:[.42,.032],social:[.42,.74],detail:'まるい アーチ'},
  {id:'beam',label:'下の まっすぐな えだ',focus:[.79,.83],near:[.63,.755],social:[.57,.75],detail:'下の えだ'}
 ]},
 'perch-aqua-cozy':{asset:'terrace-perch-v7.webp',size:[480,174],title:'小枝の テラス',stay:[.49,.713],options:[
  {id:'high',label:'高い テラス',focus:[.19,.08],near:[.36,.034],social:[.38,.707],detail:'高い テラス'},
  {id:'low',label:'低い テラス',focus:[.82,.33],near:[.66,.27],social:[.62,.718],detail:'低い テラス'}
 ]}
});
export const PERCH_DISCOVERY_IDS=Object.freeze(Object.keys(perches));
const validKey=k=>typeof k==='string'&&k.length>0&&k.length<=4096;
function profile(b){
 const {caution,curiosity,sociability}=b.personality;
 if(caution>Math.max(curiosity,sociability)||b.preference==='静かな枝')return 'quiet';
 if(b.preference==='探検'||curiosity>=55&&curiosity>=sociability)return 'curious';
 if(b.preference==='おしゃべり'||sociability>=55&&sociability>curiosity)return 'social';
 return 'calm';
}
function planFor(world,bird,context){
 if(!world||!bird||!context||!validKey(context.viewKey)||
    !world.birds?.includes(bird)||bird.home!=='resident'||!['adult','juvenile'].includes(bird.stage)||
    world.field?.place!=='home'||world.field.hostId!==null||world.guestFriendships?.active||
    world.encounters?.garden?.open||world.encounters?.raptor?.active||
    world.encounters?.active||world.encounters?.queue?.length||
    !Number.isFinite(bird.needs?.energy)||!Number.isFinite(bird.needs?.food)||
    bird.needs.energy<60||bird.needs.food<60||!homeSignal(world,bird))return null;
 const itemId=world.decor?.equipped?.perch;
 if(!Object.hasOwn(perches,itemId))return null;
 // Match the rest-entry bridge: exactly one installed item with this ID.
 // The save remains read-only even if an invalid synthetic projection arrives.
 const items=world.decor?.inventory?.filter(i=>i.id===itemId);
 if(items?.length!==1||items[0].slot!=='perch'||items[0].tier!=='cozy'||
    items[0].color!==itemId.split('-')[1])return null;
 let picks=null;
 if(context.source==='furniture'){
  if(!Array.isArray(context.picks)||context.picks.length!==2)return null;
  const result=homeFurnitureChoice(world,bird,context.picks);
  if(result?.slot!=='perch'||result.itemId!==itemId)return null;
  picks=[...context.picks];
 }else if(context.source!=='resting'||context.resting!==true)return null;
 // resting is an explicit optional invitation during the already existing
 // voluntary rest action; it does not invent a toy notice or claim a landing.
 const p=perches[itemId],type=profile(bird);
 const key=JSON.stringify(['B02',world.worldId,world.revision,bird.id,bird.bornTick,bird.stage,bird.color,bird.preference,
  bird.personality.caution,bird.personality.curiosity,bird.personality.sociability,bird.needs.energy,bird.needs.food,
  bird.action.kind,bird.action.target,bird.action.startedTick,itemId,context.source,picks,context.viewKey]);
 return {key,itemId,birdId:bird.id,source:context.source,profile:type,asset:p.asset,assetSize:[...p.size],
  title:p.title,prompt:'どこを いっしょに 見よう？',
  options:p.options.map(o=>({id:o.id,label:o.label})),
  initial:{feet:[...p.stay],pose:'rest'},canStop:true};
}
export const startPerchDiscovery=planFor;
export function answerPerchDiscovery(world,bird,context,expectedKey,choiceId){
 const plan=planFor(world,bird,context);
 if(!plan||plan.key!==expectedKey||typeof choiceId!=='string')return null;
 const p=perches[plan.itemId],index=p.options.findIndex(o=>o.id===choiceId);
 if(index<0)return null;
 const o=p.options[index],type=plan.profile,feet=type==='curious'?o.near:type==='social'?o.social:p.stay;
 const direction=o.focus[0]<feet[0]?'left':'right';
 const pose=type==='calm'?(index===0?'preen':'rest'):direction;
 const kind=type==='curious'?'approach':type==='social'?'call':type==='quiet'?'watch':'settle';
 const line=type==='curious'?o.detail+'の そばへ、ぴょん。':
  type==='social'?o.detail+'の ほうへ、ぴぴっ。':
  type==='quiet'?o.detail+'を ここから、ちらっ。':
  index===0?o.detail+'を 見てから、羽を すいっ。':o.detail+'を 見てから、ひとやすみ。';
 return {key:plan.key,itemId:plan.itemId,birdId:plan.birdId,choiceId,kind,pose,
  feet:[...feet],focus:[...o.focus],observation:o.detail,line,
  // A rest/preen frame is not an assertion of a directional gaze.
  gaze:pose===direction?direction:null,stays:type==='quiet'||type==='calm',
  next:plan.options.filter(x=>x.id!==choiceId),canStop:true,canRepeat:true};
}
// Scene placement for an isolated display panel. Always preserve the photo
// aspect ratio; exact physical foot anchor maps to gameBirdSvg (.54,.975).
// A failed image must NOT place the bird over an unverified SVG contact.
export function perchSceneGeometry(plan,reply,photoReady){
 if(!plan||!Object.hasOwn(perches,plan.itemId))return null;
 const p=perches[plan.itemId],initial=reply===null;
 if(plan.asset!==p.asset||!Array.isArray(plan.assetSize)||plan.assetSize.length!==2||
    plan.assetSize.some((v,i)=>v!==p.size[i])||!['curious','social','quiet','calm'].includes(plan.profile)||
    typeof plan.key!=='string'||!plan.key.length)return null;
 if(!initial&&(!reply||reply.birdId!==plan.birdId||reply.itemId!==plan.itemId||reply.key!==plan.key))return null;
 const option=initial?null:p.options.find(o=>o.id===reply.choiceId);
 if(!initial&&!option)return null;
 const expected=initial?p.stay:plan.profile==='curious'?option.near:plan.profile==='social'?option.social:p.stay;
 const direction=initial?null:option.focus[0]<expected[0]?'left':'right';
 const pose=initial?'rest':plan.profile==='calm'?(option===p.options[0]?'preen':'rest'):direction;
 if(!initial&&(!Array.isArray(reply.feet)||reply.feet.length!==2||reply.feet.some((v,i)=>v!==expected[i])||reply.pose!==pose))return null;
 const observation=option?.detail??null;
 if(photoReady!==true)return {mode:'fallback',pose,observation,feet:null,focus:null};
 // normalized stage coordinates: width 1, aspect 1.25; photo within stage
 // with equal aspect and vertically centered at a lower baseline.
 const width=Math.min(.84,.56/(p.size[1]/p.size[0]*1.25)),height=width*p.size[1]/p.size[0]*1.25,left=(1-width)/2,top=.90-height;
 const xy=point=>[left+point[0]*width,top+point[1]*height];
 return {mode:'photo',box:[left,top,width,height],feet:xy(expected),focus:option?xy(option.focus):null,pose};
}
