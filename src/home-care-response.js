import {allBirds} from './world-birds.js';
import {lifeStatus} from './life-care.js';
import {talkToBird,economyToken,DECOR_COLORS} from './engine.js';
import {furnitureFormName} from './furniture-forms.js';
/** Ephemeral receipt of a completed action, never an instruction to the engine.
 * Caller supplies only transaction results after a successful durable commit. */
export function homeCareResponse(world,result,{kind=result?.kind,birdId=result?.birdId,saved=false,contact=false}={}){
 if(!['feed','pet','talk','name','clean','drop'].includes(kind))return null;
 if(!saved||world.field.place!=='home'||world.encounters?.raptor?.active?.hostile||!result)return null;
 const living=b=>b&&b.home!=='departed'&&!lifeStatus(world,b)?.death&&!lifeStatus(world,b)?.condition;
 const birds=allBirds(world);
 if(birds.some(b=>b.home==='resident'&&lifeStatus(world,b)?.condition))return null;
 const eligible=b=>living(b)&&['adult','juvenile'].includes(b.stage);
 let targets=[];
 if(result.results){targets=result.results.filter(r=>r.changed).map(r=>r.birdId);}
 else if(['feed','pet'].includes(kind)&&(result.changed||kind==='pet'&&result.reason==='full'))targets=[birdId];
 else if(['talk','name'].includes(kind)&&contact&&result.topic&&!result.reason)targets=[birdId];
 targets=[...new Set(targets)].filter(id=>eligible(birds.find(b=>b.id===id)));
 const room=['clean','drop'].includes(kind)&&result.changed;
 if(!room&&!targets.length)return null;
 return {worldId:world.worldId,revision:world.revision,kind,targets,room,phase:'answer',...(kind==='talk'&&['preen','tilt','right','rest'].includes(result.homePlayPose)?{playPose:result.homePlayPose}:{})};
}
// The reply and native pose describe the same individual. Juvenile atlases
// have no tilt frame; use the real right-facing frame instead.
function petResponseStyle(bird){
 const {curiosity,sociability,caution}=bird.personality;
 if(bird.needs.energy<40)return ['rest','ぴぃ… ひとやすみ。'];
 if(caution>Math.max(curiosity,sociability))return ['rest','ぴぃ… そっと、ありがとう。'];
 if(curiosity>sociability)return [bird.stage==='juvenile'?'right':'tilt','ぴっ？ ゆびって おもしろいね。'];
 if(sociability>65)return ['preen','ぴぴっ！ いっしょだね。'];
 return ['rest','ぴっ。のんびり、いいね。'];
}
export function homeResponsePose(response,bird){
 if(!response?.targets.includes(bird.id))return null;
 if(response.playPose)return response.playPose;
 return response.phase==='settled'?'rest':response.kind==='feed'?'peck':response.kind==='pet'?petResponseStyle(bird)[0]:'tilt';
}

/** A short, presentation-only reply for a completed pet gesture. Do not
 * claim a perch, reward or successful contact from an unrelated receipt. */
export function petCareReply(world,bird,feedback){
 if(!bird||feedback?.kind!=='pet'||!feedback.saved||feedback.birdId!==bird.id||
    feedback.worldId!==world.worldId||feedback.revision!==world.revision||
    !(feedback.changed&&feedback.reason==='success'||!feedback.changed&&feedback.reason==='full'))return null;
 if(!homeCareResponse(world,feedback,{saved:true})?.targets.includes(bird.id))return null;
 const [,line]=petResponseStyle(bird);
 return (feedback.perched?'ゆびに、とまった。':feedback.reason==='full'?'元気いっぱい。':'')+line;
}

/** The caption is the whole reply even with sound off. Only reuse a gesture
 * from this open view, never infer a meal from a full food meter. */
export function nameCallReply(world,response,bird,feedback,gestureAt,previous=''){
 if(!bird||response?.kind!=='name'||response.worldId!==world.worldId||
    response.revision!==world.revision||!response.targets.includes(bird.id))return null;
 const {curiosity,sociability,caution}=bird.personality;
 const [tone,call,first,again]=bird.needs.energy<40
  ?['soft','ぴぃ…','ふわぁ。ひとやすみ。','ねむいけど、きこえたよ。']
  :caution>Math.max(curiosity,sociability)
  ?['soft','ぴぃ…','そっと よんでくれた？','こっそり、おへんじ。']
  :curiosity>sociability
  ?['rising','ぴっ、ぴい？','なになに？','こんどは なあに？']
  :['bright','ぴぴっ！','こっち、こっち！','はーい！ きこえたよ。'];
 const prefix=bird.name+'だよ。'+call+' ';
 let line=previous===prefix+first?again:first;
 if(feedback?.saved&&feedback.worldId===world.worldId&&feedback.birdId===bird.id&&
    gestureAt>=feedback.gestureAt&&gestureAt-feedback.gestureAt<=120000){
  if(feedback.kind==='feed'&&feedback.changed)line='ごちそうさま！';
  if(feedback.kind==='pet'&&(feedback.changed||feedback.reason==='full'))
   line=feedback.perched?'ゆび、あったかいね。':'なでなで、きもちよかった。';
 }
 return {tone,text:prefix+line};
}

const eligible=(world,bird)=>world.field.place==='home'&&!world.encounters?.raptor?.active?.hostile&&
 bird&&bird.home!=='departed'&&['adult','juvenile'].includes(bird.stage)&&
 !lifeStatus(world,bird)?.death&&!lifeStatus(world,bird)?.condition&&
 !world.birds.some(b=>b.home==='resident'&&lifeStatus(world,b)?.condition);
const PLAY=Object.freeze({
 bath:{words:'水浴びしよう',pose:'preen',line:'水浴びをして、羽をととのえたよ。'},
 explore:{words:'遊ぼう',pose:'tilt',line:'きょろきょろ。おうちの中をたんけんするよ。'},
 talk:{words:'こんにちは',pose:'tilt',line:'ぴぴっ！ おしゃべりしよう。'},
 rest:{words:'おやすみ',pose:'rest',line:'そばで ゆっくり。いっしょに ひとやすみ。'}
});
// Forms already belong to the installed item, not to a new skill tree.
const toyModes=Object.freeze({mint:'rhythm',rose:'explore',sky:'explore',lemon:'watch',lavender:'watch',peach:'watch',cream:'explore',aqua:'rhythm'});
export function homeToyChoice(world,bird){
 if(!eligible(world,bird))return null;
 const id=world.decor?.equipped?.toy,item=world.decor?.inventory?.find(x=>x.id===id&&x.slot==='toy');
 if(!item||!Object.hasOwn(toyModes,item.color))return null;
 const color=DECOR_COLORS.find(x=>x.id===item.color);
 if(!color)return null;
 const name=furnitureFormName('toy',color.hex),mode=toyModes[item.color];
 const {curiosity,sociability,caution}=bird.personality;
 const cautious=caution>Math.max(curiosity,sociability),tired=bird.needs.energy<40;
 let action='rest',line='そばで ゆっくり みているね。';
 if(tired)line='いまは ねむいから、また あそぼうね。';
 else if(cautious&&mode!=='watch')line='まずは ここから ながめるね。';
 else if(mode==='rhythm'&&(sociability>=55||bird.preference==='おしゃべり')){
  action='talk';line='ぴぴっ！ いつもの おとに あわせて おしゃべり。';
 }else if(mode==='explore'&&(curiosity>=55||bird.preference==='探検')){
  action='explore';line='かたちが おもしろいね。ちかくから たんけんしよう。';
 }else if(mode==='watch')line='ゆれる かたちを ゆっくり みているね。';
 const pose=action==='rest'&&mode==='watch'&&!tired&&!cautious&&curiosity>=55?'tilt':PLAY[action].pose;
 return {choice:'toy:'+id,name,mode,action,words:PLAY[action].words,pose:bird.stage==='juvenile'&&pose==='tilt'?'right':pose,answer:bird.name+'「'+name+'。'+line+'」'};
}
// Aim toward the real mounted toy only from a safe, existing contact.
// A quiet bird (or an unavailable/hidden furnishing) uses ordinary movement.
export function homeToyDirection(plan,birdBox,toyBox,action){
 if(!plan||plan.action==='rest'||action!==plan.action||!birdBox||!toyBox||![birdBox.left,birdBox.width,toyBox.left,toyBox.width,toyBox.height].every(Number.isFinite)||birdBox.width<=0||toyBox.width<=0||toyBox.height<=0)return null;
 const delta=toyBox.left+toyBox.width/2-(birdBox.left+birdBox.width/2);
 return Math.abs(delta)>12?delta<0:null;
}
const favorites=Object.freeze({'水浴び':'bath','探検':'explore','おしゃべり':'talk','静かな枝':'rest'});
// Existing memories record conversation topics, not guaranteed completed
// activities. Recall only this bird's most recent play topic, ignoring
// greetings and unrelated events. No new clock, counter or save fields.
const recallTopics=Object.freeze({
 'user-bath':{action:'bath',label:'まえの 水浴びの話',line:'まえに 水浴びの話をしたね。'},
 'user-play':{action:'explore',label:'まえの たんけんの話',line:'まえに あそびの話をしたね。'},
 'user-rest':{action:'rest',label:'まえの ひとやすみ',line:'まえに 休む話をしたね。'}
});
export function homePlayRecall(world,bird){
 if(!eligible(world,bird))return null;
 const memory=bird.memories.findLast(m=>m.otherId===null&&Object.hasOwn(recallTopics,m.kind));
 if(!memory)return null;
 const topic=recallTopics[memory.kind];
 // Reuse existing choices when they already lead to this activity.
 const choice=topic.action==='explore'?(bird.preference==='探検'?'favorite':'recall-explore'):topic.action;
 return {...topic,choice};
}
/** An invitation, not an order. Decide using existing individual traits and
 * the energy BEFORE the ordinary conversation care takes effect. */
export function homePlayPlan(world,bird,choice){
 if(!eligible(world,bird))return null;
 const toy=homeToyChoice(world,bird);
 if(toy?.choice===choice)return toy;
 const recall=homePlayRecall(world,bird),remembering=!!recall&&recall.choice===choice;
 if(!['favorite','bath','rest'].includes(choice)&&!remembering)return null;
 let action,why='';
 const cautious=bird.personality.caution>Math.max(bird.personality.curiosity,bird.personality.sociability);
 if(choice==='rest')action='rest';
 else if(bird.needs.energy<40){action='rest';why='いまは ちょっと ねむいな。';}
 else if(choice==='favorite'){action=favorites[bird.preference]||'talk';why='好きなのは '+bird.preference+'。';}
 else if(choice==='recall-explore'){
  if(cautious){action='rest';why='たんけんは またこんど。';}
  else action='explore';
 }else if(bird.preference!=='水浴び'&&cautious){
  action='rest';why='水場は またこんど。';
 }else action='bath';
 const plan=PLAY[action];
 return {action,words:plan.words,pose:bird.stage==='juvenile'&&plan.pose==='tilt'?'right':plan.pose,answer:bird.name+'「'+(remembering?recall.line:'')+why+plan.line+'」'};
}
/** Reuse the existing conversation transaction, its shared care budget and
 * memory, without awarding anything extra, changing identity or drawing RNG. */
export function inviteHomePlay(world,birdId,choice,now,token){
 const expected=economyToken(world);
 if(token?.worldId!==expected.worldId||token?.revision!==expected.revision)
  return {reason:'stale',answer:'おうちが変わったよ。もう一度選んでね。',gemAward:0,goldAward:0,careChanged:false};
 const bird=world.birds.find(b=>b.id===birdId),plan=homePlayPlan(world,bird,choice);
 if(!plan)return {reason:'unavailable',answer:'いまは そっと見守ろう。',gemAward:0,goldAward:0,careChanged:false};
 const result=talkToBird(world,birdId,plan.words,now,token);
 if(!result.topic||result.reason||!eligible(world,bird))return result;
 bird.action={kind:plan.action,target:null,startedTick:world.tick};
 return {...result,answer:plan.answer,homePlayPose:plan.pose};
}
