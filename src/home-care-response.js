import {allBirds} from './world-birds.js';
import {lifeStatus} from './life-care.js';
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
