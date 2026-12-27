import {isAlive,lifeStatus} from './life-care.js';

export const COMPANION_GARDEN_MEMORY='companion-garden-memory';
export const COMPANION_FAMILY_MEMORY='companion-family-memory';
export const COMPANION_WATER_MEMORY='companion-water-memory';
export const companionWaterScenes={ripple:'水の わ',mirror:'水かがみ'};
export const companionClues={
 listen:'風に ゆれる 葉の「さら、かさ」。',
 look:'えだの すきまに 細い ひかり。'
};
const gardenReplies={
 '水浴び':{listen:['preen','葉の おとに あわせて、羽を ふるっと ゆらした。'],look:['right','ゆれる ひかりを、羽を かたむけて 見た。']},
 '探検':{listen:['right','おとが する ほうへ くるっと むいた。'],look:['left','首を かしげて えだの すきまを 見た。']},
 'おしゃべり':{listen:['left','葉の おとに「ピッ」と こたえた。'],look:['right','ひかりを 見つけて「ピピッ」と よんだ。']},
 '静かな枝':{listen:['rest','えだで じっと 耳を すました。'],look:['left','動かずに、ひかりの ほうへ 目を むけた。']}
};
export function companionGardenReply(bird,choice){
 return (gardenReplies[bird.preference]||gardenReplies['静かな枝'])[choice];
}

export function companionReady(w,bird){
 return bird?.home==='resident'&&['juvenile','adult'].includes(bird.stage)&&
  isAlive(w,bird)&&!lifeStatus(w,bird)?.condition;
}

export function companionGardenObservation(w,{selectedBirdId=null,blocked=false}={}){
 return gardenObservation(w,'komorebi',selectedBirdId,blocked);
}

export function companionWaterObservation(w,{selectedBirdId=null,blocked=false}={}){
 return gardenObservation(w,'mizukagami',selectedBirdId,blocked);
}

function gardenObservation(w,gardenId,selectedBirdId,blocked){
 const {garden,gardenFriends,active,queue,raptor}=w.encounters;
 if(blocked||!garden.open||garden.id!==gardenId||raptor?.active||active||queue.length)return null;
 const birds=gardenFriends.attendees.map(id=>w.birds.find(b=>b.id===id)).filter(b=>companionReady(w,b));
 const bird=birds.find(b=>b.id===selectedBirdId)||birds[0];
 if(!bird)return null;
 const key=JSON.stringify([w.worldId,garden.id,garden.visits[garden.id],bird.id]);
 if(gardenId!=='mizukagami')return {bird,key};
 const other=birds.find(candidate=>candidate.id!==bird.id);
 const pair=other?[bird,other]:[bird];
 return {bird,key,surface:'water',birds:pair,pairKey:JSON.stringify(pair.map(candidate=>candidate.id))};
}

const waterReplies={
 '水浴び':{ripple:['preen','水の わに あわせて、羽を ふるっと ゆらした。'],mirror:['peck','くちばしを 下げると、水の中の かおも うごいた。']},
 '探検':{ripple:['right','いちばん 外の わまで、目で 追いかけた。'],mirror:['tilt','首を かしげると、水の中の かおも かしげた。']},
 'おしゃべり':{ripple:['left','ひろがる わに「ピッ」と 声を かけた。'],mirror:['right','右を むくと、水の中の かおも 右を むいた。']},
 '静かな枝':{ripple:['rest','岸で とまって、わが ひろがるのを 見ていた。'],mirror:['left','じっと のぞくと、水の中にも じっとした かおが あった。']}
};
export function companionWaterReply(bird,choice){
 return (waterReplies[bird.preference]||waterReplies['静かな枝'])[choice];
}

export const companionWaterMemoryKey=(ids,choice)=>choice+':'+[...ids].sort().join(',');
export function storedCompanionWaterMemory(w,ids,choice){
 const key=companionWaterMemoryKey(ids,choice);
 return w.journal.find(row=>row.kind===COMPANION_WATER_MEMORY&&companionWaterMemoryKey(row.ids,row.data.choice)===key);
}

export function validCompanionWaterMemory(entry){
 const {choice,replies,stages}=entry.data;
 if(typeof choice!=='string'||!Object.hasOwn(companionWaterScenes,choice)||entry.condition!==companionWaterScenes[choice]||
   entry.result!=='ふたりで 水べを 見た'||!Array.isArray(replies)||replies.length!==2||
   !Array.isArray(stages)||stages.length!==2||!stages.every(stage=>['juvenile','adult'].includes(stage)))return false;
 return replies.every(reply=>Array.isArray(reply)&&reply.length===2&&
   Object.values(waterReplies).some(variants=>variants[choice][0]===reply[0]&&variants[choice][1]===reply[1]));
}

export function storedCompanionMemory(w,birdId,choice){
 return w.journal.find(e=>e.kind===COMPANION_GARDEN_MEMORY&&e.ids[0]===birdId&&e.data.choice===choice);
}

export function validCompanionMemory(entry){
 const choice=entry.data?.choice;
 return entry.ids.length===1&&typeof choice==='string'&&Object.hasOwn(companionClues,choice)&&
  entry.condition===companionClues[choice]&&Object.values(gardenReplies).some(reply=>reply[choice][1]===entry.result);
}

export function companionHomeReply(bird,choice){
 const tired=bird.needs.energy<40||bird.action.kind==='nest';
 if(tired||bird.preference==='静かな枝'){
  if(choice==='listen')return ['rest','となりで 目をとじて、リズムを きいた。'];
  return [tired?'rest':'left','となりで そっと 光のほうに 目を むけた。'];
 }
 if(choice==='listen')
  return bird.preference==='おしゃべり'?['left','「ピッ、ピピッ」と リズムを かえした。']:['tilt','トン、トトンに あわせて、首を かしげた。'];
 return bird.preference==='探検'?['right','先に くるっと むいて、こっちだよ と見あげた。']:['left','となりで おなじ ほうを むいた。'];
}

export function companionFamilyChildren(w,parent){
 const ready=bird=>companionReady(w,bird)&&bird.needs.energy>=40&&bird.action.kind!=='nest';
 if(w.field.place!=='home'||w.encounters.garden.open||w.encounters.raptor.active||!ready(parent))return [];
 return w.birds.filter(bird=>bird.parents.includes(parent.id)&&ready(bird));
}

const familyCopy={
 listen:'葉の おとの しぐさを まねした。',
 look:'ひかりを 見つけた ときの しぐさを まねした。'
};
const familyOwn={
 listen:{
  '水浴び':['preen','羽を ふわっと ゆらして、じぶんの リズムを つくった。'],
  '探検':['peck','とまり木を つついて、トトン、トン。'],
  'おしゃべり':['right','「ピピッ、ピッ」と ちがう リズムを かえした。'],
  '静かな枝':['rest','じっと 耳を すまして、さいごの おとまで きいた。']
 },
 look:{
  '水浴び':['preen','羽に うつった ひかりを のぞきこんだ。'],
  '探検':['peck','足もとで ゆれる べつの ひかりを 見つけた。'],
  'おしゃべり':['right','べつの ひかりを 見つけて「ピッ」と よんだ。'],
  '静かな枝':['rest','近くの ひかりが ゆれるのを、じっと 見た。']
 }
};

export function companionFamilyReply(source,child,approach){
 const choice=source.data.choice;
 const parentPose=Object.values(gardenReplies).find(reply=>reply[choice][1]===source.result)[choice][0];
 if(approach==='copy')return {parentPose,childPose:parentPose,line:familyCopy[choice]};
 const [pose,line]=familyOwn[choice][child.preference]||familyOwn[choice]['静かな枝'];
 return {parentPose,childPose:pose===parentPose?(pose==='right'?'left':'back'):pose,line};
}

// The line written to the diary identifies the original gesture even
// when replaying it with a grown bird or a different current preference.
export function companionFamilyRecall(record,source){
 if(!source||!validCompanionFamilyMemory(record,source))return null;
 const choice=source.data.choice;
 const parentPose=Object.values(gardenReplies).find(reply=>reply[choice][1]===source.result)?.[choice][0];
 if(!parentPose)return null;
 if(record.data.approach==='copy')return parentPose;
 const [pose]=Object.values(familyOwn[choice]).find(([,line])=>line===record.result);
 return pose===parentPose?(pose==='right'?'left':'back'):pose;
}

export function storedCompanionFamilyMemory(w,source,childId){
 return w.journal.find(e=>e.kind===COMPANION_FAMILY_MEMORY&&e.ids[0]===source.ids[0]&&
  e.ids[1]===childId&&e.data.gardenChoice===source.data.choice);
}

export function validCompanionFamilyMemory(entry,source){
 const {gardenChoice,approach}=entry.data;
 if(!source||source.ids[0]!==entry.ids[0]||source.data.choice!==gardenChoice||
  source.tick>entry.tick||source.at>entry.at||entry.condition!==companionClues[gardenChoice])return false;
 if(approach==='copy')return entry.result===familyCopy[gardenChoice];
 return approach==='own'&&Object.values(familyOwn[gardenChoice]).some(([,line])=>line===entry.result);
}
