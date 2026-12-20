import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,createBird,talkToBird,economyToken,validateWorld,equipDecoration} from '../src/engine.js';
import {homePlayPlan,homePlayRecall,homeToyChoice,homeToyDirection,inviteHomePlay,homeCareResponse,homeResponsePose} from '../src/home-care-response.js';
import {poseAtlas} from '../src/bird-poses.js';
import {fieldPositions} from '../src/field-visuals.js';
const NOW=Date.UTC(2026,10,16);
const fresh=()=>{const w=createWorld(NOW,42);w.paused=true;w.birds[0].needs.energy=80;return w;};
for(const [preference,action,words,memory] of [
 ['水浴び','bath','水浴びしよう','user-bath'],['探検','explore','遊ぼう','user-play'],
 ['おしゃべり','talk','こんにちは','user-hello'],['静かな枝','rest','おやすみ','user-rest']
])test('favorite invitation follows '+preference+' and only uses ordinary conversation care',()=>{
 const w=fresh(),b=w.birds[0];b.preference=preference;
 createBird(w,{home:'resident'});const before=structuredClone(w),token=economyToken(w);
 const plan=homePlayPlan(w,b,'favorite');assert.deepEqual(w,before);
 assert.equal(plan.action,action);assert.equal(plan.words,words);
 const expected=structuredClone(w),ordinary=talkToBird(expected,b.id,words,NOW,token);
 expected.birds[0].action={kind:action,target:null,startedTick:w.tick};
 const result=inviteHomePlay(w,b.id,'favorite',NOW,token);
 assert.equal(result.gemAward,ordinary.gemAward);assert.equal(result.goldAward,ordinary.goldAward);
 assert.equal(b.memories.at(-1).kind,memory);assert.match(result.answer,new RegExp(preference));
 assert.deepEqual(w,expected);assert.equal(w.seed,before.seed);validateWorld(w);
 const reply=homeCareResponse(w,result,{kind:'talk',birdId:b.id,saved:true,contact:true});
 assert.equal(homeResponsePose(reply,b),plan.pose);
 assert.equal(homeResponsePose({...reply,phase:'settled'},b),plan.pose);
 assert.ok(poseAtlas(b.color,b.stage).poses[plan.pose]);
});
test('same bird can explore, bathe at a different contact, or rest; tired and cautious birds may stay quiet',()=>{
 const w=fresh(),b=w.birds[0];b.preference='探検';b.personality={curiosity:80,sociability:55,caution:20};
 const initial=fieldPositions([b],'wide','home').get(b.id);
 inviteHomePlay(w,b.id,'favorite',NOW,economyToken(w));assert.equal(b.action.kind,'explore');
 inviteHomePlay(w,b.id,'bath',NOW,economyToken(w));assert.equal(b.action.kind,'bath');
 const bathing=fieldPositions([b],'wide','home').get(b.id);assert.notDeepEqual([bathing.x,bathing.y],[initial.x,initial.y]);
 inviteHomePlay(w,b.id,'rest',NOW,economyToken(w));assert.equal(b.action.kind,'rest');
 b.needs.energy=30;let plan=homePlayPlan(w,b,'bath');assert.equal(plan.action,'rest');
 inviteHomePlay(w,b.id,'bath',NOW,economyToken(w));assert.equal(b.action.kind,'rest');
 b.needs.energy=90;b.personality={curiosity:25,sociability:35,caution:90};
 plan=homePlayPlan(w,b,'bath');assert.equal(plan.action,'rest');assert.match(plan.answer,/またこんど/);
 b.preference='水浴び';assert.equal(homePlayPlan(w,b,'bath').action,'bath');
});
test('invalid, stale, away, ill and nestling requests leave the entire world untouched',()=>{
 for(const variant of ['invalid','stale','park','departed','egg','chick','ill','dead','hostile']){
  const w=fresh(),b=w.birds[0];let choice='favorite',token=economyToken(w);
  if(variant==='invalid')choice='bogus';if(variant==='stale')token.revision--;
  if(variant==='park')w.field.place='park';if(variant==='departed')b.home='departed';
  if(['egg','chick'].includes(variant))b.stage=variant;
  if(variant==='ill')w.lifecycle.birds[0].condition={kind:'injury'};
  if(variant==='dead')w.lifecycle.birds[0].death={cause:'illness',at:NOW,tick:0};
  if(variant==='hostile')w.encounters.raptor.active={hostile:true};
  const before=structuredClone(w),result=inviteHomePlay(w,b.id,choice,NOW,token);
  assert.ok(result.reason);assert.deepEqual(w,before);assert.equal(result.gemAward,0);
 }
});

test('each bird remembers its own last play conversation across a serialized return, not a new greeting',()=>{
 const w=fresh(),a=w.birds[0],b=createBird(w,{home:'resident'}),c=createBird(w,{home:'resident'});
 a.preference='水浴び';a.personality={curiosity:80,sociability:50,caution:20};
 b.preference='静かな枝';b.needs.energy=80;
 assert.equal(homePlayRecall(w,c),null);
 assert.equal(homePlayPlan(w,c,undefined),null);
 assert.equal(homePlayPlan(w,c,'recall-explore'),null);
 talkToBird(w,a.id,'遊ぼう',NOW,economyToken(w));
 inviteHomePlay(w,b.id,'bath',NOW,economyToken(w));
 if(b.memories.at(-1).kind!=='user-bath')talkToBird(w,b.id,'水浴びしよう',NOW,economyToken(w));
 talkToBird(w,a.id,'こんにちは',NOW,economyToken(w),{callName:true});
 const returned=JSON.parse(JSON.stringify(w)),[ra,rb,rc]=returned.birds,before=structuredClone(returned);
 assert.deepEqual(homePlayRecall(returned,ra),{action:'explore',label:'まえの たんけんの話',line:'まえに あそびの話をしたね。',choice:'recall-explore'});
 assert.equal(homePlayRecall(returned,rb).choice,'bath');
 assert.equal(homePlayRecall(returned,rc),null);
 assert.deepEqual(returned,before);
 validateWorld(returned);
 // The same bird now has a real choice between its preference and the old topic.
 assert.equal(homePlayPlan(returned,ra,'favorite').action,'bath');
 const plan=homePlayPlan(returned,ra,'recall-explore');
 assert.equal(plan.action,'explore');assert.match(plan.answer,/まえに あそびの話/);
 const expected=structuredClone(returned),token=economyToken(returned);
 const ordinary=talkToBird(expected,ra.id,'遊ぼう',NOW,token);
 expected.birds[0].action={kind:'explore',target:null,startedTick:returned.tick};
 const result=inviteHomePlay(returned,ra.id,'recall-explore',NOW,token);
 assert.equal(result.gemAward,ordinary.gemAward);assert.equal(result.goldAward,ordinary.goldAward);
 assert.deepEqual(returned,expected);assert.equal(returned.seed,before.seed);
 assert.deepEqual(returned.birds.slice(1),before.birds.slice(1));
 validateWorld(returned);
 // Reused controls carry memory without duplicating a bath/rest choice.
 assert.match(homePlayPlan(returned,rb,'bath').answer,/まえに 水浴びの話/);
 ra.preference='探検';assert.equal(homePlayRecall(returned,ra).choice,'favorite');
});

test('remembered play may become rest; a superseded topic cannot start an old invitation',()=>{
 const w=fresh(),b=w.birds[0];b.preference='水浴び';
 talkToBird(w,b.id,'遊ぼう',NOW,economyToken(w));
 b.needs.energy=25;
 const tired=homePlayPlan(w,b,'recall-explore');
 assert.equal(tired.action,'rest');assert.match(tired.answer,/まえに あそびの話.*ねむい/);
 b.needs.energy=80;b.personality={curiosity:20,sociability:30,caution:90};
 const cautious=homePlayPlan(w,b,'recall-explore');
 assert.equal(cautious.action,'rest');assert.match(cautious.answer,/またこんど/);
 inviteHomePlay(w,b.id,'recall-explore',NOW,economyToken(w));
 assert.equal(homePlayRecall(w,b).choice,'rest');
 const before=structuredClone(w);
 assert.equal(inviteHomePlay(w,b.id,'recall-explore',NOW,economyToken(w)).reason,'unavailable');
 assert.deepEqual(w,before);
 for(const location of ['park','home']){
  w.field.place=location;
  if(location==='home')w.encounters.raptor.active={hostile:true};
  assert.equal(homePlayRecall(w,b),null);
 }
});

test('owned toys change the real invitation, without adding any new transaction or saved fields',()=>{
 const w=fresh(),b=w.birds[0];b.preference='探検';b.personality={curiosity:85,sociability:75,caution:10};
 for(const color of ['sky','peach'])w.decor.inventory.push({id:'toy-'+color+'-cozy',slot:'toy',color,tier:'cozy'});
 const initial=structuredClone(w);
 const cases=[['mint','talk','user-hello'],['sky','explore','user-play'],['peach','rest','user-rest']];
 for(const [color,action,memory] of cases){
  equipDecoration(w,'toy-'+color+'-cozy');const before=structuredClone(w),plan=homeToyChoice(w,b);
  assert.equal(plan.action,action);assert.equal(plan.choice,'toy:toy-'+color+'-cozy');
  assert.deepEqual(w,before);
  const expected=structuredClone(w),token=economyToken(w),original=talkToBird(expected,b.id,plan.words,NOW,token);
  expected.birds[0].action={kind:action,target:null,startedTick:w.tick};
  const result=inviteHomePlay(w,b.id,plan.choice,NOW,token);
  assert.equal(result.gemAward,original.gemAward);assert.equal(result.goldAward,original.goldAward);
  assert.equal(b.memories.at(-1).kind,memory);assert.deepEqual(w,expected);validateWorld(w);
 }
 assert.equal(w.seed,initial.seed);assert.equal(w.tick,initial.tick);
 const before=structuredClone(w);
 assert.equal(inviteHomePlay(w,b.id,'toy:toy-mint-cozy',NOW,economyToken(w)).reason,'unavailable');
 assert.deepEqual(w,before);
 b.needs.energy=30;assert.equal(homeToyChoice(w,b).action,'rest');
 b.needs.energy=90;b.personality={curiosity:25,sociability:35,caution:90};
 equipDecoration(w,'toy-sky-cozy');assert.equal(homeToyChoice(w,b).action,'rest');
 w.field.place='park';assert.equal(homeToyChoice(w,b),null);
});

test('autonomous interest aims at the actual toy only for active matching choices, not rest or hidden toys',()=>{
 const left={left:30,width:20,height:40},right={left:200,width:20,height:40},bird={left:100,width:40};
 assert.equal(homeToyDirection({action:'explore'},bird,left,'explore'),true);
 assert.equal(homeToyDirection({action:'talk'},bird,right,'talk'),false);
 for(const plan of [null,{action:'rest'},{action:'bath'}])assert.equal(homeToyDirection(plan,bird,right,'explore'),null);
 assert.equal(homeToyDirection({action:'explore'},bird,{...right,width:0},'explore'),null);
 assert.equal(homeToyDirection({action:'explore'},bird,{...right,left:110},'explore'),null);
});
