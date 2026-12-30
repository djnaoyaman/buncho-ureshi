import {validRoomArt,validRoomArtMemory} from './room-art.js';
import {expeditionObservations,homeDiscoveryMemory,familyDiscoveryMemory} from './garden-expedition.js';
import {allBirds} from './world-birds.js';
import {lifeStatus} from './life-care.js';
import {COMPANION_GARDEN_MEMORY,COMPANION_FAMILY_MEMORY,COMPANION_WATER_MEMORY,companionFamilyRecall,companionWaterScenes,validCompanionWaterMemory,soloWaterArtMemory,companionReady} from './garden-companion-memory.js';
import {talkToBird,economyToken,homeToyReaction,homeCompanionCandidates,familyReunionOffer,bumpRevision} from './engine.js';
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
// A conversation in gestures. The bird chooses the distance. Nothing
// here is a care receipt or a command to change a bird's saved activity.
export function homeSignal(world,bird,choice=null,previous=null,firstCare=null){
 // Only the completed first-care gesture may hand over the eat/talk pose.
 // The action in the saved world remains as it was.
 const completed=bird&&firstCare?.worldId===world.worldId&&firstCare.revision===world.revision&&
  firstCare.birdId===bird?.id&&(
   firstCare.kind==='feed'&&bird.action.kind==='eat'||firstCare.kind==='pet'&&bird.action.kind==='talk');
 if(!eligible(world,bird)||bird.home!=='resident'||(bird.action.kind!=='rest'&&!completed)||
    bird.action.target!==null||bird.needs.food<60||!world.birds.includes(bird))return null;
 const {curiosity,sociability,caution}=bird.personality;
 const quiet=caution>Math.max(curiosity,sociability);
 const young=bird.stage==='juvenile',look=young?'right':'tilt';
 const tired=bird.needs.energy<60;
 const key={worldId:world.worldId,revision:world.revision,birdId:bird.id};
 const show=(pose,line,perched=false)=>({...key,pose,line,perched,choice});
 if(choice===null){
  if(tired)return show('rest','ふわっ。まるく なったよ');
  if(quiet)return show('left','ちらっ。こっちを 見たよ');
  return show(look,young?'ぴっ。ふりむいたよ':'こてん。首を かしげたよ');
 }
 if(!['copy','stay'].includes(choice))return null;
 const copy=choice==='copy';
 if(tired)return copy?show('rest','ふたりで まんまる。'):show('preen','ゆっくり 羽のおていれ。');
 const close=previous?.perched&&previous.worldId===key.worldId&&
  previous.revision===key.revision&&previous.birdId===bird.id;
 if(close){
  if(!copy)return show('rest','ゆびの上で もちになった。',true);
  return previous.pose===look?show('preen','こんどは 羽を すいっ。',true)
   :show(look,young?'ゆびの上で くるっ。':'ゆびの上で こてん。',true);
 }
 if(quiet)return copy?show(look,young?'ちらっ。見つめあった。':'あれっ。首を かしげた。')
  :show('preen','そっとしてたら ゆびに ぴとっ。',true);
 if(!copy)return show('preen','となりで 羽を すいっ。');
 return show(look,young?'ぴょん。ゆびで くるっ。':'ゆびに ぴょん。もう一度 こてん。',true);
}
// A room pose can refresh several times before the player answers.
const discoverySignals=new WeakMap();
function roomMemoryRecords(world,birdId){
 let cached=discoverySignals.get(world);
 if(cached?.revision!==world.revision||cached?.journal!==world.journal){
  const memories=new Map(),companion=new Map(),water=new Map(),sources=new Map(),birds=new Map(allBirds(world).map(b=>[b.id,b]));
  for(const event of world.journal){
   // Only a genuine solo observation belongs to this individual. A pair's
   // memory continues to use its own diary and family play, never a solo card.
   if(event.kind===COMPANION_WATER_MEMORY){
    if(event.ids.length===1&&event.data&&validCompanionWaterMemory(event)){
     const id=event.ids[0],list=water.get(id)||[];
     list.push({eventId:event.id,scene:event.data.choice,reply:event.data.replies[0]});
     water.set(id,list);
    }
    continue;
   }
   if(event.kind===COMPANION_GARDEN_MEMORY){
    sources.set(event.ids[0]+':'+event.data.choice,event);
    continue;
   }
   if(event.kind===COMPANION_FAMILY_MEMORY){
    const [parentId,childId]=event.ids;
    const source=sources.get(parentId+':'+event.data.gardenChoice);
    const pose=companionFamilyRecall(event,source);
    if(pose&&birds.get(childId)?.parents.includes(parentId)){
     const list=companion.get(childId)||[];
     list.push({eventId:event.id,parentId,pose,cue:event.data.gardenChoice,gesture:event.result});
     companion.set(childId,list);
    }
    continue;
   }
   const personal=homeDiscoveryMemory(event),memory=personal||familyDiscoveryMemory(event);
   if(!memory)continue;
   const recipient=personal?event.ids[0]:event.ids[1];
   const parent=personal?null:birds.get(event.ids[0]);
   if(!personal&&(!parent||!birds.get(recipient)?.parents.includes(parent.id)))continue;
   const entry=world.expedition.entries.find(e=>e.path===memory.path);
   if(entry?.completedTick!=null&&entry.completedTick<=event.tick&&
      expeditionObservations(entry).some(o=>o.approach===memory.approach)){
    // Keep the latest moment of each kind so both can come up in one visit.
    const other=(memories.get(recipient)||[]).find(item=>!!item.parent!==!!parent);
    const recall={...memory,eventId:event.id,parent,entry};
    memories.set(recipient,other?[recall,other]:[recall]);
   }
  }
  for(const list of companion.values())list.reverse();
  for(const list of water.values())list.reverse();
  cached={revision:world.revision,journal:world.journal,memories,companion,water};
  discoverySignals.set(world,cached);
 }
 return {expedition:cached.memories.get(birdId)||[],companion:cached.companion.get(birdId)||[],water:cached.water.get(birdId)||[]};
}

// A past solo moment may come up on a later visit, not just on the way
// back from the garden. This is presentation, not another diary entry.
function waterRecall(world,bird,lead,choice,previous,played){
 if(world.encounters.garden.open||world.encounters.raptor.active)return null;
 const memories=roomMemoryRecords(world,bird.id).water;
 const memory=choice===null?memories.find(m=>!played?.has(m.eventId))
  :previous?.water&&memories.find(m=>m.eventId===previous.memoryId);
 if(!memory)return null;
 const [recordedPose]=memory.reply;
 const young=bird.stage==='juvenile'&&recordedPose==='tilt';
 const pose=young?'right':recordedPose;
 const recall={...lead,water:true,memoryId:memory.eventId,choice};
 if(choice===null)return {...recall,pose,line:'まえに いっしょに 見た '+companionWaterScenes[memory.scene]+'。おぼえてる？'};
 if(choice==='copy'){
  const now={tilt:'首を かしげた。',right:'くるっと ふりむいた。',left:'そっと こっちを 見た。',preen:'羽を すいっ。',peck:'くちばしを 下げた。',rest:'じっと まるく なった。'};
  return {...recall,pose,line:bird.name+'は、あのとき みたいに '+(now[pose]||'そっと ふりむいた。')};
 }
 if(choice!=='stay')return null;
 const finish=pose==='rest'?'preen':'rest';
 return {...recall,pose:finish,line:bird.name+'は、'+(finish==='preen'?'となりで 羽を すいっ。':'そばで まあるく なった。')};
}
export function homeWaterRecallDestination(world,bird,signal){
 if(!signal?.water||signal.worldId!==world.worldId||signal.revision!==world.revision||
    signal.birdId!==bird?.id||!homeSignal(world,bird)||bird.needs.energy<60||
    world.encounters.garden.open||world.encounters.raptor.active||world.encounters.active||world.encounters.queue.length)return null;
 return roomMemoryRecords(world,bird.id).water.some(m=>m.eventId===signal.memoryId)?'mizukagami':null;
}

// The bird starts a replay of a moment already shared in the room.
export function homeMemorySignal(world,bird,choice=null,previous=null,played=null){
 const lead=homeSignal(world,bird);
 if(!lead||bird.needs.energy<60)return null;
 if(choice!==null&&(previous?.worldId!==world.worldId||previous.revision!==world.revision||previous.birdId!==bird.id))return null;
 if(choice!==null&&previous?.water)return waterRecall(world,bird,lead,choice,previous,played);
 const {companion,expedition:memories}=roomMemoryRecords(world,bird.id);
 const remembered=choice===null?companion.find(item=>!played?.has(item.eventId)&&companionSignalParent(world,bird,item.parentId))
  :previous.companion&&companion.find(item=>item.eventId===previous.memoryId&&item.parentId===previous.parentId);
 if(remembered){
  const parent=companionSignalParent(world,bird,remembered.parentId);
  if(!parent)return null;
  const {pose,gesture,cue,eventId}=remembered;
  const recall={...lead,companion:true,memoryId:eventId,parentId:parent.id,choice};
  if(choice===null)return {...recall,pose,line:parent.name+'と あそんだ '+(cue==='listen'?'葉の おと':'えだの ひかり')+'。また やってみる？'};
  if(choice==='copy')return {...recall,pose,line:bird.name+'は、'+gesture};
  if(choice!=='stay')return null;
  const finish=cue==='listen'&&pose!=='preen'?'preen':pose==='left'?'rest':'left';
  return {...recall,pose:finish,line:bird.name+'は、'+(finish==='preen'?'さいごに 羽を すいっ。':finish==='rest'?'そっと 目を とじた。':'ゆっくり ふりむいた。')};
 }
 if(previous?.companion)return null;
 const memory=choice===null?memories.find(item=>!played?.has(item.eventId))
  :memories.find(item=>item.eventId===previous?.memoryId);
 if(!memory)return choice===null?waterRecall(world,bird,lead,choice,previous,played):null;
 const recall={...lead,memoryId:memory.eventId,inherited:!!memory.parent};
 if(choice===null){
  const intro=memory.parent?memory.parent.name+'が おしえてくれた':'まえに あそんだ';
  return {...recall,pose:'left',line:intro+'「'+memory.observation+'」。'};
 }
 if(previous?.worldId!==world.worldId||previous.revision!==world.revision||
    previous.birdId!==bird.id||previous.memoryId!==memory.eventId)return null;
 if(choice==='stay')return {...recall,choice,pose:'rest',line:'ふわっ。ふたりで ひとやすみ。'};
 if(choice!=='copy')return null;
 const young=bird.stage==='juvenile';
 if(memory.approach==='listen'){
  if(memory.parent&&memory.actions[1]!=='talk'){
   return {...recall,choice,pose:young?'right':'tilt',line:'ぴっ、ぴぴっ。ちいさく おへんじ。'};
  }
  const line=memory.action==='rest'?'ぴっ、ぴぴっ。小さく 羽を すいっ。':'ぴっ、ぴぴっ。いっしょに 羽を すいっ。';
  return {...recall,choice,pose:'preen',line};
 }
 return {...recall,choice,pose:young?'right':'tilt',line:young?'くるっ。ふたりで ふりむいたよ。':'こてん。ふたりで 首を かしげたよ。'};
}

// Spend a moment with the bird who brought up this particular place.
export function homeMemoryGarden(world,bird,signal,choice=null,{alreadyOpen=false,exchange=null}={}){
 if(!signal?.memoryId||signal.companion||signal.water||signal.worldId!==world.worldId||signal.revision!==world.revision||
    signal.birdId!==bird?.id||world.encounters.raptor?.active||
    ![null,'look','listen'].includes(choice))return null;
 // A normal tick can change a bird's idle activity during observation.
 // Revalidate the same resident and its health without timing the choice.
 if(alreadyOpen){
  if(!eligible(world,bird)||bird.home!=='resident'||!world.birds.includes(bird))return null;
 }else if(!homeSignal(world,bird)||bird.needs.energy<60)return null;
 const memory=roomMemoryRecords(world,bird.id).expedition.find(m=>m.eventId===signal.memoryId);
 if(!memory)return null;
 const {curiosity,sociability,caution}=bird.personality;
 const quiet=bird.preference==='静かな枝'||caution>Math.max(curiosity,sociability);
 const known=expeditionObservations(memory.entry).find(o=>o.approach===choice);
 let pose='left',line='';
 if(choice==='listen'){
  if(quiet)line='くちばしを とじて、そっと みみを すました。';
  else {pose='preen';line='ぴっ、ぴぴっ。おとの まねを した。';}
 }
 if(choice==='look'){
  pose=quiet?'rest':bird.stage==='juvenile'?'right':'tilt';
  line=quiet?'となりで、じっと ながめた。':'きらっとした ところを のぞいた。';
 }
 const {gardenId,actorIds}=memory.entry;
 const regulars=world.encounters.gardenFriends?.regulars||[];
 const friend=known?(regulars.find(r=>!actorIds.includes(r.id)&&r.memories.some(m=>m.gardenId===gardenId))||
  regulars.find(r=>actorIds.includes(r.id))):null;
 if(exchange&&(!friend||friend.id!==exchange.friendId||!['home','friend'].includes(exchange.first)))return null;
 return {bird,gardenId,path:memory.path,remembered:memory.observation,
  choice,known:known?.label||'',pose,line,friend,
  exchange:exchange?memoryGardenMoves(bird,quiet,friend,choice,exchange.first):null};
}

function memoryGardenMoves(bird,quiet,friend,choice,first){
 const listen=choice==='listen',turn=bird.stage==='juvenile'?'right':'tilt';
 const own=[
  {pose:quiet?turn:listen?'preen':'right',line:quiet?(listen?'こくん。おとの はじまりを しらせた。':'こてん。もようを みつけた。'):(listen?'ぴっ、ぴぴっ。みずや かぜの おとを まねた。':'くるっ。みつけた かたちを まねた。')},
  {pose:quiet?'rest':turn,line:quiet?'となりに ならんで、そっと うなずいた。':listen?'ぴぴっ、ぴっ。ちがう リズムで こたえた。':'こてん。むきを かえて まねした。'}
 ];
 const other={
  watch:[
   {pose:'left',line:listen?'しずかに きいてから、こくんと あいず。':'もようの はしに きづいて、そちらを むいた。'},
   {pose:'tilt',line:listen?'おとが やむところで、首を かしげた。':'こてん。ちがう かくどから のぞいた。'}
  ],
  chat:[
   {pose:'preen',line:listen?'ぴぴっ。みつけた おとを よびかけた。':'ぴっ。みつけた かたちを しらせた。'},
   {pose:'left',line:listen?'ぴっ、ぴっ。くちばしで へんじした。':'ぴぴっ。もようを みつめて へんじした。'}
  ],
  play:[
   {pose:'right',line:listen?'とん、ととん。あしで おとを まねた。':'くるっ。かたちに そって むきを かえた。'},
   {pose:'preen',line:listen?'ととん、とん。ちがう ところで はずんだ。':'すいっ。はねで かたちを なぞった。'}
  ]
 }[friend.favorite];
 const homeMove=i=>({id:bird.id,name:bird.name,...own[i]});
 const friendMove=i=>({id:friend.id,name:friend.name,...other[i]});
 return first==='home'?[homeMove(0),friendMove(1)]:[friendMove(0),homeMove(1)];
}

function inheritedSignalReply(world,lead,response){
 const memory=roomMemoryRecords(world,lead.id).expedition.find(item=>item.eventId===response.memoryId);
 const peer=memory?.parent;
 if(!peer||!homeSignal(world,peer)||peer.needs.energy<60)return null;
 if(response.choice==='stay')return {peer,pose:'rest',line:'いっしょに ひとやすみ。'};
 if(response.choice!=='copy')return null;
 const move=memory.actions[0];
 const pose=move==='talk'?'preen':peer.stage==='juvenile'?'right':'tilt';
 if(move==='rest'||pose===response.pose)return {peer,pose:'left',line:lead.name+'を そっと見てる。'};
 return {peer,pose,line:pose==='preen'?'羽を すいっ。':pose==='right'?'くるっと ふりむいた。':'こてん。首を かしげた。'};
}

// The other bird replies from its own spot. An old response or a bird
// that has since left the room cannot carry the exchange forward.
export function homeFamilySignal(world,lead,response){
 if(!response?.choice||response.worldId!==world.worldId||response.revision!==world.revision||
    response.birdId!==lead?.id||!homeSignal(world,lead)||lead.needs.energy<60)return null;
 if(response.companion){
  const answer=homeMemorySignal(world,lead,response.choice,response);
  if(!answer)return null;
  const peer=companionSignalParent(world,lead,answer.parentId);
  return answer.choice==='copy'?{peer,pose:answer.pose,line:lead.name+'の しぐさを まねした。'}
   :{peer,pose:answer.pose==='left'?'right':'left',line:'となりで そっと 見ていた。'};
 }
 if(response.water)return null;
 if(response.memoryId)return inheritedSignalReply(world,lead,response);
 const peer=world.birds.find(b=>b.id!==lead.id&&
  (b.parents.includes(lead.id)||lead.parents.includes(b.id))&&
  b.needs.energy>=60&&homeSignal(world,b));
 if(!peer)return null;
 if(response.choice==='stay')return {peer,pose:'rest',line:'そばで まるくなった。'};
 if(response.choice!=='copy')return null;
 const {curiosity,sociability,caution}=peer.personality;
 if(caution>Math.max(curiosity,sociability))return {peer,pose:'left',line:lead.name+'を そっと見てる。'};
 if(response.pose==='preen')return {peer,pose:'preen',line:lead.name+'と、羽を すいっ。'};
 return peer.stage==='juvenile'
  ?{peer,pose:'right',line:lead.name+'を見て、くるっと ふりむいた。'}
  :{peer,pose:'tilt',line:lead.name+'の まねをして、こてん。'};
}
function companionSignalParent(world,child,parentId){
 if(child.home!=='resident'||world.encounters.garden.open||world.encounters.raptor.active)return null;
 if(!child.parents.includes(parentId))return null;
 const parent=world.birds.find(b=>b.id===parentId&&b.home==='resident'&&b.needs.energy>=60);
 return homeSignal(world,parent)?parent:null;
}
const PLAY=Object.freeze({
 bath:{words:'水浴びしよう',pose:'preen',line:'水浴びをして、羽をととのえたよ。'},
 explore:{words:'遊ぼう',pose:'tilt',line:'きょろきょろ。おうちの中をたんけんするよ。'},
 talk:{words:'こんにちは',pose:'tilt',line:'ぴぴっ！ おしゃべりしよう。'},
 rest:{words:'おやすみ',pose:'rest',line:'そばで ゆっくり。いっしょに ひとやすみ。'}
});
// Keep the individual and family invitation on the same toy reaction rules.
export function homeToyChoice(world,bird){
 return eligible(world,bird)?homeToyReaction(world,bird):null;
}
export function homeToyInterest(world,bird){
 if(!bird||bird.home!=='resident'||bird.action.kind!=='rest'||bird.action.target!==null||
    bird.needs.energy<60||bird.needs.food<60)return null;
 const plan=homeToyChoice(world,bird);
 return plan?{...plan,interest:plan.action==='rest'?'watch':'approach'}:null;
}
// Offer real, installed furnishings, without writing a care action or save.
const homeFurnitureSlots=Object.freeze(['bath','toy','perch']);
// A proved former resident can join a resident's read-only choice, including
// the ordinary visit pose immediately after an explicit reunion. Do not widen
// the standalone signal, care or outing eligibility of any visitor.
function homeFurnitureVisitor(world,bird,resident){
 return bird?.home==='visitor'&&bird.stage==='adult'&&world.birds.includes(bird)&&
  resident?.home==='resident'&&homeSignal(world,resident)&&
  eligible(world,bird)&&['rest','visit'].includes(bird.action.kind)&&
  bird.action.target===null&&bird.needs.food>=60&&
  familyReunionOffer(world,bird.id)?.ready===true&&
  homeCompanionCandidates(world,resident).includes(bird);
}
export function homeFurnitureOptions(world,bird,resident=null){
 if(world.encounters?.garden?.open||world.encounters?.raptor?.active||
    !(homeSignal(world,bird)||homeFurnitureVisitor(world,bird,resident)))return [];
 const items=homeFurnitureSlots.map(slot=>world.decor.inventory.find(item=>
  item.slot===slot&&item.id===world.decor.equipped[slot])).filter(Boolean);
 return items.length>=2?items:[];
}
export function homeFurnitureChoice(world,bird,picks,resident=null){
 const options=homeFurnitureOptions(world,bird,resident);
 if(!Array.isArray(picks)||picks.length!==2||picks[0]===picks[1])return null;
 const candidates=picks.map(id=>options.find(item=>item.id===id));
 if(candidates.some(item=>!item))return null;
 if(bird.needs.energy<60)return {slot:null,pose:'rest',line:'ふわっ。いまは ひとやすみ。'};
 const {curiosity,sociability,caution}=bird.personality;
 const shy=caution>Math.max(curiosity,sociability),toy=homeToyReaction(world,bird);
 const score=item=>item.slot==='bath'?(bird.preference==='水浴び'?100:shy?5:25+curiosity/5):
  item.slot==='perch'?(bird.preference==='静かな枝'||shy?100:20+caution/5):
  toy?.action==='talk'||toy?.action==='explore'?80:
  bird.preference==='探検'&&!shy?55:15;
 // A tie follows a fixed furnishing order, not the child's tap order.
 const chosen=[...candidates].sort((a,b)=>score(b)-score(a)||homeFurnitureSlots.indexOf(a.slot)-homeFurnitureSlots.indexOf(b.slot))[0];
 if(shy&&chosen.slot!=='perch'&&score(chosen)<40)return {slot:null,pose:'rest',line:'ちらっ。いまは ここから ながめるね。'};
 const pose=chosen.slot==='bath'?(bird.preference==='水浴び'?'preen':bird.stage==='juvenile'?'right':'tilt'):
  chosen.slot==='perch'?'rest':toy?.pose||'tilt';
 const line=chosen.slot==='bath'?(bird.preference==='水浴び'?'ぱしゃっ。水の そばが いいな。':'水の ふちを のぞいたよ。'):
  chosen.slot==='perch'?'えだへ ぴょん。ここで ゆっくり。':
  toy?.action==='talk'?'ぴぴっ。おとが 気になるね。':toy?.action==='explore'?'きょろっ。おもちゃを 見にいくよ。':'おもちゃを そっと ながめるよ。';
 return {slot:chosen.slot,itemId:chosen.id,pose,line};
}
// The equipped object and the bird's readiness may change before the child joins.
export function inviteHomeToyFromInterest(world,birdId,choice,token){
 const empty={gemAward:0,goldAward:0,careChanged:false},expected=economyToken(world);
 if(token?.worldId!==expected.worldId||token?.revision!==expected.revision)return {...empty,reason:'stale',answer:'もう一度 えらんでね。'};
 const bird=world.birds.find(b=>b.id===birdId),plan=homeToyInterest(world,bird);
 if(!plan||plan.choice!==choice)return {...empty,reason:'unavailable',answer:'いまは そっと見守ろう。'};
 bird.action={kind:plan.action,target:null,startedTick:world.tick};
 bumpRevision(world);
 return {...empty,topic:'play',answer:plan.answer,homePlayPose:plan.pose};
}
// Aim toward the real mounted toy only from a safe, existing contact.
// A quiet bird (or an unavailable/hidden furnishing) uses ordinary movement.
export function homeToyDirection(plan,birdBox,toyBox,action){
 if(!plan||plan.action==='rest'||action!==plan.action||!birdBox||!toyBox||![birdBox.left,birdBox.width,toyBox.left,toyBox.width,toyBox.height].every(Number.isFinite)||birdBox.width<=0||toyBox.width<=0||toyBox.height<=0)return null;
 const delta=toyBox.left+toyBox.width/2-(birdBox.left+birdBox.width/2);
 return Math.abs(delta)>12?delta<0:null;
}
const favorites=Object.freeze({'水浴び':'bath','探検':'explore','おしゃべり':'talk','静かな枝':'rest'});
const firstPlayGestures={
 bath:{cue:'「ぱしゃっ」と 水浴びの まね。',pose:'preen',copy:'羽を ふるっ。水浴びの まねを かえした。',stay:'羽を すいっ。そばで 羽を ととのえた。',stayPose:'rest'},
 explore:{cue:'きょろっ。むこうが 気になるみたい。',pose:'right',copy:'くるっ。いっしょの ほうを むいた。',stay:'むこうと きみを、かわるがわる 見た。',stayPose:'left'},
 talk:{cue:'「ピッ、ピピッ」と こえを かけた。',pose:'left',copy:'「ピピッ」と、まねした あいずに こたえた。',stay:'こっちを 見てから、小さく「ピッ」。',stayPose:'right'},
 rest:{cue:'えだで ふわっ。のんびり すごしたいみたい。',pose:'rest',copy:'ふわっ。まねっこを 見て まるくなった。',stay:'羽を ゆるめて、そばで 目を とじた。',stayPose:'preen'}
};
/** Only the UI's completed first-care receipt can open this conversation. */
export function firstCarePlaySignal(world,bird,receipt,choice=null){
 if(!bird||receipt?.worldId!==world.worldId||receipt.birdId!==bird.id||
  !['feed','pet','name'].includes(receipt.kind)||![null,'copy','stay'].includes(choice)||
  !eligible(world,bird)||world.encounters.garden.open||bird.home!=='resident'||!world.birds.includes(bird)||
  bird.action.target!==null||bird.needs.food<60)return null;
 const careAction={feed:'eat',pet:'talk',name:'rest'}[receipt.kind];
 if(!['rest',careAction].includes(bird.action.kind))return null;
 const show=(pose,line,perched=false)=>({worldId:world.worldId,revision:world.revision,birdId:bird.id,choice,pose,line,perched,firstCare:true});
 if(bird.needs.energy<60)return choice==='stay'?show('preen','そっと 羽を ゆるめた。')
  :show('rest',choice==='copy'?'ふわっ。まねっこを 見て、そっと まるくなった。':'ふわっ。いまは ひとやすみ。');
 const gesture=firstPlayGestures[favorites[bird.preference]||'talk'];
 if(choice===null)return show(gesture.pose,gesture.cue);
 const {curiosity,sociability,caution}=bird.personality;
 const quiet=caution>Math.max(curiosity,sociability),copy=choice==='copy';
 const perched=copy?!quiet&&bird.preference!=='静かな枝':quiet||bird.preference==='静かな枝';
 const distance=perched?' ゆびに ぴとっ。':'';
 return show(copy?gesture.pose:gesture.stayPose,gesture[choice]+distance,perched);
}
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

const milestone=e=>['pair','egg','hatch','grow'].includes(e?.kind)&&(e.kind!=='grow'||['juvenile','adult'].includes(e.data?.stage));
export function roomArtMemoryReference(world,event){
 if(!event||!world?.journal?.includes(event)||!(homeDiscoveryMemory(event)||familyDiscoveryMemory(event)||milestone(event)||soloWaterArtMemory(event)))return null;
 const ref={worldId:world.worldId,eventId:event.id,at:event.at,ids:[...event.ids]};
 return validRoomArtMemory(ref)?ref:null;
}
export function roomArtMemory(world,bird,ref){
 if(!validRoomArtMemory(ref)||ref.worldId!==world?.worldId||!ref.ids.includes(bird?.id))return null;
 const e=world.journal?.find(e=>e.id===ref.eventId&&e.at===ref.at&&e.ids.length===ref.ids.length&&e.ids.every((id,i)=>id===ref.ids[i]));
 if(!e)return null;
 const water=soloWaterArtMemory(e);
 if(water){
  if(!world.birds.includes(bird)||!companionReady(world,bird)||world.field.place!=='home'||
     world.encounters.garden.open||world.encounters.raptor.active||world.encounters.active||world.encounters.queue.length)return null;
  return {water:true,observation:companionWaterScenes[water.choice],past:water.reply[1]};
 }
 const personal=homeDiscoveryMemory(e),family=familyDiscoveryMemory(e);
 if(personal||family)return personal||{...family,action:family.actions[e.ids.indexOf(bird.id)]};
 if(!milestone(e))return null;
 // A birth or growth card depicts a real event, not a claim that the
 // youngster remembers its life before hatching. Current individual choice
 // determines how each actual participant looks at the family picture.
 const child=e.kind!=='pair'&&e.ids[0]===bird.id;
 const observation=e.kind==='pair'?'ふたりの きねんび':e.kind==='egg'?(child?'たまごだった 日':'たまごが うまれた日'):e.kind==='hatch'?(child?'うまれた 日':'ひなが かえった日'):child?'大きくなった 日':'成長を 見まもった日';
 const {curiosity,sociability,caution}=bird.personality;
 const action=caution>Math.max(curiosity,sociability)||bird.preference==='静かな枝'?'rest':curiosity>sociability?'explore':'talk';
 return {observation,action,milestone:true};
}

// Looking together at the chosen artwork is a free invitation: the bird's
// real action changes, not its hunger, care allowance, RNG or relationship.
export function homeArtPlan(world,bird,art){
 if(!eligible(world,bird)||!art||!validRoomArt(art))return null;
 const {curiosity,sociability,caution}=bird.personality;
 if(bird.action.target!==null||['nest','incubate','court','brood'].includes(bird.action.kind))return null;
 const memory=roomArtMemory(world,bird,art.memory);
 let action='rest',line='そばで ゆっくり見よう。';
 if(memory?.water){
  const tired=bird.needs.energy<40||bird.needs.food<40;
  if(!tired&&bird.preference!=='静かな枝'&&caution<=Math.max(curiosity,sociability)){
   action=bird.preference==='探検'||curiosity>sociability?'explore':bird.preference==='おしゃべり'||sociability>=65?'talk':'rest';
  }
  const now=tired?'ここで ひとやすみ。':action==='explore'?'近くで えを 見た。':action==='talk'?'えの そばで ぴぴっと よんだ。':'そっと えを ながめた。';
  line='あの日：'+memory.past+' いま：'+now;
 }
 else if(bird.needs.energy<40||bird.needs.food<40)line='いまは ここで ひとやすみ。';
 else if(memory){
  action=memory.action;
  line=memory.observation+(memory.milestone?'の えだね。':'、おぼえてるよ。')+(action==='talk'?'ぴぴっ！':action==='explore'?(memory.milestone?'よく 見てみよう！':'もういちど たんけん！'):'そっと ながめよう。');
 }
 else if(caution>Math.max(curiosity,sociability))line='そっと ながめているよ。';
 else if(art.theme==='nature'&&(curiosity>=sociability||bird.preference==='探検')){action='explore';line='絵の みどり。おうちも たんけんしよう！';}
 else if(art.theme==='friends'&&(sociability>=curiosity||bird.preference==='おしゃべり')){action='talk';line='絵のなかの なかまたち。ぴぴっ！';}
 else if(art.theme==='friends'){action='explore';line='あの絵、よく見てみよう。';}
 else if(art.theme==='nature'){line='絵の みどりを ながめて、のんびり。';}
 const pose=PLAY[action].pose;
 return {action,pose:bird.stage==='juvenile'&&pose==='tilt'?'right':pose,answer:bird.name+'「'+line+'」',...(memory?{memory:true}:{})};
}
// This is intentionally the same genuine frame/participant check as the
// individual invitation. Two named existing participants can choose to look
// together, with actual paired native actions and no second memory or reward.
export function homeArtCompanions(world,bird,art){
 if(!roomArtMemory(world,bird,art?.memory)||!homeArtPlan(world,bird,art)||bird.needs.food<40||bird.needs.energy<40)return [];
 const wary=(x,y)=>x.personality.caution>62&&(x.relations[y.id]?.trust??0)<40&&(x.relations[y.id]?.meetings??0)<3;
 return homeCompanionCandidates(world,bird).filter(peer=>roomArtMemory(world,peer,art.memory)&&homeArtPlan(world,peer,art)&&peer.needs.food>=40&&peer.needs.energy>=40&&!wary(bird,peer)&&!wary(peer,bird));
}
export function homeArtComparison(world,bird,art){
 const memory=roomArtMemory(world,bird,art?.memory);
 if(!memory?.path)return [];
 const route=world.expedition?.entries.find(entry=>entry.path===memory.path&&Number.isSafeInteger(entry.completedTick));
 const observations=expeditionObservations(route);
 return observations.length===2?observations:[];
}
function artGestureReceipt(world,art,observation,participants,tired=false){
 const ids=[...art.memory.ids];
 return {worldId:world.worldId,sourceId:art.memory.eventId,ids,approach:observation.approach,
  label:observation.label,actions:ids.map(id=>tired?'tired':participants.find(bird=>bird.id===id).action.kind),
  tick:world.tick,at:world.lifecycle.seenAt};
}
function compareArtReaction(bird,approach){
 const {curiosity,sociability,caution}=bird.personality;
 const quiet=bird.preference==='静かな枝'||caution>Math.max(curiosity,sociability);
 if(approach==='listen'){
  if(!quiet&&(bird.preference==='おしゃべり'||sociability>=60))return {action:'talk',line:'リズムに あわせて ぴぴっ'};
  return {action:'rest',line:'そっと 耳をすませた'};
 }
 if(!quiet&&(bird.preference==='探検'||curiosity>=45))return {action:'explore',line:'近づいて もようを 見た'};
 return {action:'rest',line:'じっと もようを ながめた'};
}
export function inviteHomeArtTogether(world,birdId,peerId,art,token,approach=null){
 const expected=economyToken(world),empty={gemAward:0,goldAward:0,careChanged:false};
 if(token?.worldId!==expected.worldId||token?.revision!==expected.revision)return {...empty,reason:'stale',answer:'もう一度 えらんでね。'};
 const bird=world.birds.find(b=>b.id===birdId),peer=homeArtCompanions(world,bird,art).find(b=>b.id===peerId);
 if(!peer)return {...empty,reason:'unavailable',answer:'いまは そっと見守ろう。'};
 if(approach!==null){
  const observation=homeArtComparison(world,bird,art).find(o=>o.approach===approach);
  if(!observation)return {...empty,reason:'unavailable',answer:'いまは そっと見守ろう。'};
  const a=compareArtReaction(bird,approach),b=compareArtReaction(peer,approach);
  // Both birds react to the same artwork. They remain available for the other choice.
  bird.action={kind:a.action,target:null,startedTick:world.tick};
  peer.action={kind:b.action,target:null,startedTick:world.tick};
  bumpRevision(world);
  const pose=bird.stage==='juvenile'&&a.action!=='rest'?'right':PLAY[a.action].pose;
  return {...empty,topic:'play',answer:observation.label+'。'+bird.name+'は '+a.line+'。'+peer.name+'は '+b.line+'。',homePlayPose:pose,artGesture:artGestureReceipt(world,art,observation,[bird,peer])};
 }
 const a=homeArtPlan(world,bird,art),b=homeArtPlan(world,peer,art);
 bird.action={kind:a.action,target:peer.id,startedTick:world.tick};
 peer.action={kind:b.action,target:bird.id,startedTick:world.tick};
 bumpRevision(world);
 const labels={talk:'ぴぴっと おしゃべり',explore:'近くで 見ている',rest:'そっと ながめている'};
 return {...empty,topic:'play',answer:bird.name+'は '+labels[a.action]+'。'+peer.name+'は '+labels[b.action]+'。いっしょに 見ると いいね。',homePlayPose:a.pose};
}
export function inviteHomeArt(world,birdId,art,token,approach=null){
 const expected=economyToken(world),empty={gemAward:0,goldAward:0,careChanged:false};
 if(token?.worldId!==expected.worldId||token?.revision!==expected.revision)return {...empty,reason:'stale',answer:'もう一度 えらんでね。'};
 const bird=world.birds.find(b=>b.id===birdId),plan=homeArtPlan(world,bird,art);
 if(!plan)return {...empty,reason:'unavailable',answer:'いまは そっと見守ろう。'};
 let response=plan,observation;
 const tired=bird.needs.energy<40||bird.needs.food<40;
 if(approach!==null){
  observation=art.memory?.ids?.length===1&&homeArtComparison(world,bird,art).find(o=>o.approach===approach);
  if(!observation)return {...empty,reason:'unavailable',answer:'いまは そっと見守ろう。'};
  const reaction=tired
   ? {action:'rest',line:'そばで ひとやすみした'}
   : compareArtReaction(bird,approach);
  const pose=bird.stage==='juvenile'&&reaction.action!=='rest'?'right':PLAY[reaction.action].pose;
  response={action:reaction.action,pose,answer:observation.label+'。'+bird.name+'は '+reaction.line+'。'};
 }
 bird.action={kind:response.action,target:null,startedTick:world.tick};
 bumpRevision(world);
 return {...empty,topic:'play',answer:response.answer,homePlayPose:response.pose,...(observation?{artGesture:artGestureReceipt(world,art,observation,[bird],tired)}:{})};
}

// Reuse the current invitation rules for the actual birds in this old note.
export function canReplayArtGesture(world,entry,art){
 if(entry?.kind!=='room-art-gesture'||!art?.memory||art.memory.eventId!==entry.data?.sourceId||
    !Array.isArray(entry.ids)||![1,2].includes(entry.ids.length)||!world.journal.includes(entry))return false;
 const bird=world.birds.find(b=>b.id===entry.ids[0]);
 if(!homeArtPlan(world,bird,art)||!homeArtComparison(world,bird,art).some(o=>o.approach===entry.data.approach))return false;
 return entry.ids.length===1||homeArtCompanions(world,bird,art).some(b=>b.id===entry.ids[1]);
}
export function replayArtGesture(world,entryId,art,token){
 const entry=world.journal.find(e=>e.id===entryId);
 if(!canReplayArtGesture(world,entry,art))return null;
 const [bird,peer]=entry.ids;
 return peer?inviteHomeArtTogether(world,bird,peer,art,token,entry.data.approach)
   :inviteHomeArt(world,bird,art,token,entry.data.approach);
}

// Match the actual displayed subject to a healthy resting resident's interests.
// This is not a reward, a new action, or a change to the simulation.
export function homeArtInterest(world,bird,theme,memory=null){
 if(!eligible(world,bird)||bird.home!=='resident'||bird.action.kind!=='rest'||bird.action.target!==null||
    bird.needs.food<60||bird.needs.energy<60)return null;
 if(roomArtMemory(world,bird,memory))return 2700;
 const {curiosity,sociability,caution}=bird.personality;
 if(theme==='nature'&&caution<=curiosity&&(curiosity>=60&&curiosity>=sociability||bird.preference==='探検'))return 2200;
 if(theme==='friends'&&caution<=sociability&&(sociability>=65&&sociability>=curiosity||bird.preference==='おしゃべり'))return 2500;
 if(theme==='quiet'&&(caution>Math.max(curiosity,sociability)||bird.preference==='静かな枝'))return 2600;
 return null;
}
// Join the bird's own look with its real artwork and current readiness.
export function inviteHomeArtFromGaze(world,birdId,art,token){
 const bird=world.birds.find(b=>b.id===birdId);
 if(!art||!validRoomArt(art)||!homeArtInterest(world,bird,art.theme,art.memory)){
  return {reason:'unavailable',answer:'いまは そっと見守ろう。',gemAward:0,goldAward:0,careChanged:false};
 }
 const memory=roomArtMemory(world,bird,art.memory);
 const approach=art.memory?.ids?.length===1&&homeArtComparison(world,bird,art).some(o=>o.approach===memory?.approach)
   ?memory.approach:null;
 return inviteHomeArt(world,birdId,art,token,approach);
}
export function homeArtGaze(world,bird,theme,birdBox,artBox,clip,memory=null){
 const duration=homeArtInterest(world,bird,theme,memory);
 const inside=r=>r&&clip&&[r.left,r.right,r.top,r.bottom,clip.left,clip.right,clip.top,clip.bottom].every(Number.isFinite)&&
  r.right>r.left&&r.bottom>r.top&&r.left>=clip.left&&r.right<=clip.right&&r.top>=clip.top&&r.bottom<=clip.bottom;
 if(!duration||!inside(birdBox)||!inside(artBox))return null;
 const dx=(artBox.left+artBox.right-birdBox.left-birdBox.right)/2;
 // A picture directly above the perch uses the genuine back-facing frame.
 // The wall is behind the bird: its center must still be above the bird.
 if(Math.abs(dx)<8)return artBox.top+artBox.bottom<birdBox.top+birdBox.bottom-16?{pose:'back',duration}:null;
 return {pose:dx<0?'left':'right',duration};
}
