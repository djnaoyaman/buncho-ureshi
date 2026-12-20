import {talkToBird,economyToken} from './engine.js';
import {lifeStatus} from './life-care.js';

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
const favorites=Object.freeze({'水浴び':'bath','探検':'explore','おしゃべり':'talk','静かな枝':'rest'});
/** An invitation, not an order. Decide using existing individual traits and
 * the energy BEFORE the ordinary conversation care takes effect. */
export function homePlayPlan(world,bird,choice){
 if(!['favorite','bath','rest'].includes(choice)||!eligible(world,bird))return null;
 let action,why='';
 if(choice==='rest')action='rest';
 else if(bird.needs.energy<40){action='rest';why='いまは ちょっと ねむいな。';}
 else if(choice==='favorite'){action=favorites[bird.preference]||'talk';why='好きなのは '+bird.preference+'。';}
 else if(bird.preference!=='水浴び'&&bird.personality.caution>Math.max(bird.personality.curiosity,bird.personality.sociability)){
  action='rest';why='水場は またこんど。';
 }else action='bath';
 const plan=PLAY[action];
 return {action,words:plan.words,pose:bird.stage==='juvenile'&&plan.pose==='tilt'?'right':plan.pose,answer:bird.name+'「'+why+plan.line+'」'};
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
