import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,createBird,economyToken,validateWorld,eventText,homeCompanionCandidates,inviteHomeCompanion,equipDecoration,acceptIndependence,familyReunionOffer,inviteIndependentFamily,dismissHomeFriend} from '../src/engine.js';
import {gameCardSeed} from "../src/diary-paper.js";
import {fieldPositions,packedSocialRows} from '../src/field-visuals.js';
const NOW=Date.UTC(2026,11,20);
function family(){
 const w=createWorld(NOW,42);w.paused=true;
 const a=w.birds[0],b=createBird(w,{name:'ゆき',home:'resident',sex:'male'}),c=createBird(w,{name:'そら',home:'resident',stage:'juvenile',parents:[a.id,b.id],generation:1});
 a.partner=b.id;b.partner=a.id;a.pairTick=b.pairTick=w.tick;
 for(const x of [a,b,c]){x.personality={curiosity:70,sociability:60,caution:20};x.needs.energy=80;}
 a.preference=b.preference='水浴び';c.preference='静かな枝';
 validateWorld(w);return w;
}
function choose(w,a,b,token=economyToken(w)){return inviteHomeCompanion(w,a.id,b.id,token);}
test('choosing a family member changes their actual shared action, relationship and individual memories without currency or clock changes',()=>{
 const w=family(),[a,b,c]=w.birds,before=structuredClone(w);
 assert.deepEqual(homeCompanionCandidates(w,a).map(x=>x.id),[b.id,c.id]);assert.deepEqual(w,before);
 const alternate=structuredClone(w),[aa,bb,cc]=alternate.birds;
 const bath=choose(w,a,b),play=choose(alternate,aa,cc);
 assert.equal(bath.topic,'bath');assert.equal(play.topic,'play');
 for(const [world,x,y,other,kind] of [[w,a,b,c,'bath'],[alternate,aa,cc,bb,'play']]){
  assert.deepEqual(x.action,{kind,target:y.id,startedTick:world.tick});
  assert.deepEqual(y.action,{kind,target:x.id,startedTick:world.tick});
  assert.equal(x.relations[y.id].meetings,1);assert.equal(y.relations[x.id].trust,12);
  const e=world.events.at(-1);assert.equal(e.kind,kind);assert.deepEqual(e.ids,[x.id,y.id]);
  assert.ok(eventText(world,e).includes(x.name));assert.ok(eventText(world,e).includes(y.name));
  assert.deepEqual(x.memories.at(-1),{kind,otherId:y.id,tick:world.tick});
  assert.deepEqual(y.memories.at(-1),{kind,otherId:x.id,tick:world.tick});
  assert.deepEqual(other,before.birds.find(z=>z.id===other.id));
  const restored=structuredClone(world);
  for(const z of restored.birds){const original=before.birds.find(v=>v.id===z.id);for(const key of ['action','relations','memories','mood','needs'])z[key]=original[key];}
  for(const key of ['revision','nextEvent','events'])restored[key]=before[key];
  assert.deepEqual(restored,before);
  assert.deepEqual(validateWorld(JSON.parse(JSON.stringify(world))),world);
  const positions=fieldPositions(world.birds,'wide','home');
  assert.equal(positions.get(x.id).y,positions.get(y.id).y);
  assert.ok(Math.abs(positions.get(x.id).x-positions.get(y.id).x)<.25);
 }
});
test('declines and stale or invalid requests are read-only, including unsuitable partners',()=>{
 for(const scenario of ['tired','hungry','wary','nest','stale','self','visitor','departed','egg','chick','ill','dead','away','hostile','open']){
  const w=family(),[a,b]=w.birds;let peer=b,token=economyToken(w);
  if(scenario==='tired')b.needs.energy=30;if(scenario==='hungry')a.needs.food=20;
  if(scenario==='wary')b.personality.caution=90;if(scenario==='nest')a.action.kind='nest';
  if(scenario==='stale')token.revision--;if(scenario==='self')peer=a;
  if(['visitor','departed'].includes(scenario))b.home=scenario;
  if(['egg','chick'].includes(scenario))b.stage=scenario;
  if(scenario==='ill')w.lifecycle.birds.find(s=>s.birdId===b.id).condition={kind:'injury'};
  if(scenario==='dead')w.lifecycle.birds.find(s=>s.birdId===b.id).death={cause:'illness',at:NOW,tick:0};
  if(scenario==='away')w.field.place='park';if(scenario==='hostile')w.encounters.raptor.active={hostile:true};
  if(scenario==='open')w.encounters.garden.open=true;
  const before=structuredClone(w),result=choose(w,a,peer,token);
  assert.ok(result.reason,scenario);assert.equal(result.gemAward,0);assert.deepEqual(w,before,scenario);
 }
});
test('an existing pair keeps playing, and repeating or reversing a meeting does not farm progress',()=>{
 const w=family(),[a,b,c]=w.birds;
 choose(w,a,b);let before=structuredClone(w);
 assert.equal(choose(w,b,a).reason,'together');assert.equal(choose(w,c,b).reason,'busy');assert.deepEqual(w,before);
 a.action.kind=b.action.kind='rest';a.action.target=b.action.target=null;
 before=structuredClone(w);choose(w,b,a);
 for(const x of w.birds)assert.deepEqual(x.relations,before.birds.find(y=>y.id===x.id).relations);
 assert.deepEqual(w.events,before.events);assert.deepEqual(w.economy,before.economy);assert.equal(w.seed,before.seed);
});
test('a saturated event counter never rewrites old diary IDs',()=>{
 const w=family(),[a,b]=w.birds;w.nextEvent=Number.MAX_SAFE_INTEGER;const before=structuredClone(w);
 choose(w,a,b);assert.deepEqual(w.events,before.events);assert.deepEqual(w.journal,before.journal);assert.equal(w.nextEvent,before.nextEvent);
});

test('one family toy creates two individual actual actions, a shared memory, and bounded ordinary relationship effects',()=>{
 const initial=family(),[a,b,c]=initial.birds;
 a.personality={curiosity:85,sociability:80,caution:10};a.preference='探検';
 c.personality={curiosity:30,sociability:35,caution:40};c.preference='静かな枝';
 initial.decor.inventory.push({id:'toy-sky-cozy',slot:'toy',color:'sky',tier:'cozy'});
 for(const [item,kind,word] of [['toy-mint-cozy','talk','木玉とベル'],['toy-sky-cozy','explore','木のはしご']]){
  const w=structuredClone(initial),[x,other,y]=w.birds;equipDecoration(w,item);const before=structuredClone(w);
  const result=inviteHomeCompanion(w,x.id,y.id,economyToken(w),'toy:'+item);
  assert.equal(result.topic,'play');assert.ok(result.answer.includes(word));assert.ok(result.answer.includes('そっと見ていた'));
  assert.deepEqual(x.action,{kind,target:y.id,startedTick:w.tick});assert.deepEqual(y.action,{kind:'rest',target:x.id,startedTick:w.tick});
  assert.equal(x.needs.play,before.birds[0].needs.play+10);assert.equal(y.needs.play,before.birds[2].needs.play+4);
  const e=w.events.at(-1);assert.deepEqual(e.ids,[x.id,y.id]);assert.equal(e.condition,'おもちゃ：'+word);
  assert.equal(eventText(w,e),result.answer);assert.deepEqual(x.memories.at(-1),{kind:'play',otherId:y.id,tick:w.tick});
  assert.deepEqual(y.memories.at(-1),{kind:'play',otherId:x.id,tick:w.tick});
  assert.deepEqual(other,before.birds[1]);assert.deepEqual(validateWorld(JSON.parse(JSON.stringify(w))),w);
  const pos=fieldPositions(w.birds,'wide','home');assert.equal(pos.get(x.id).y,pos.get(y.id).y);
  assert.ok(Math.abs(pos.get(x.id).x-pos.get(y.id).x)<.25);
  const row=packedSocialRows([[x,other,y]],new Set())[0];assert.deepEqual(row.map(z=>z.id).sort(),[x,other,y].map(z=>z.id).sort());assert.equal(Math.abs(row.indexOf(x)-row.indexOf(y)),1);
  const restored=structuredClone(w);
  for(const z of restored.birds){const original=before.birds.find(v=>v.id===z.id);for(const key of ['action','relations','memories','mood','needs'])z[key]=original[key];}
  for(const key of ['revision','nextEvent','events'])restored[key]=before[key];assert.deepEqual(restored,before);
 }
});

test('toy invitation honors tired or unfamiliar birds, stale equipment, and busy pairs; switching activities cannot farm memories or progress',()=>{
 const w=family(),[a,b,c]=w.birds;a.personality={curiosity:85,sociability:80,caution:10};a.preference='探検';
 c.personality={curiosity:20,sociability:30,caution:90};
 w.decor.inventory.push({id:'toy-sky-cozy',slot:'toy',color:'sky',tier:'cozy'});
 const chooseToy=(x,y,item='toy-mint-cozy')=>inviteHomeCompanion(w,x.id,y.id,economyToken(w),'toy:'+item);
 for(const [peer,reason] of [[c,'space'],[b,'rest']]){
  if(peer===b)b.needs.energy=20;
  const before=structuredClone(w);assert.equal(chooseToy(a,peer).reason,reason);assert.deepEqual(w,before);
 }
 b.needs.energy=80;
 let before=structuredClone(w);assert.equal(chooseToy(a,b,'toy-sky-cozy').reason,'unavailable');assert.deepEqual(w,before);
 chooseToy(a,b);before=structuredClone(w);assert.equal(chooseToy(b,a).reason,'together');assert.deepEqual(w,before);
 c.personality.caution=20;before=structuredClone(w);assert.equal(chooseToy(c,b).reason,'busy');assert.deepEqual(w,before);
 equipDecoration(w,'toy-sky-cozy');before=structuredClone(w);
 assert.equal(chooseToy(a,b).reason,'unavailable');assert.deepEqual(w,before);
 assert.equal(chooseToy(a,b,'toy-sky-cozy').topic,'play');assert.equal(a.action.kind,'explore');
 for(const key of ['events','journal','economy','decor','tick','seed','clock','nextEvent'])assert.deepEqual(w[key],before[key],key);
 for(const x of w.birds)for(const key of ['relations','memories','needs','mood'])assert.deepEqual(x[key],before.birds.find(y=>y.id===x.id)[key]);
 assert.deepEqual(validateWorld(JSON.parse(JSON.stringify(w))),w);
});

test('an independently departed adult can return from the archive and share a real toy memory without replacing identity or old history',()=>{
 const w=family(),[a,b,c]=w.birds;c.stage='adult';
 for(let i=0;i<3;i++)createBird(w,{home:'resident'});
 a.preference='探検';a.personality={curiosity:85,sociability:80,caution:10};
 c.preference='静かな枝';c.personality={curiosity:30,sociability:35,caution:40};
 w.decor.inventory.push({id:'toy-sky-cozy',slot:'toy',color:'sky',tier:'cozy'});equipDecoration(w,'toy-sky-cozy');
 assert.equal(acceptIndependence(w,[c.id],economyToken(w),NOW).changed,true);
 const stranger=createBird(w,{home:'departed',name:c.name});w.adoption.dismissed.push(stranger.id);
 w.birds=w.birds.filter(x=>x!==c);w.archive.push(c);
 validateWorld(w);
 const before=structuredClone(w);
 assert.equal(familyReunionOffer(w,stranger.id),null);
 assert.deepEqual(familyReunionOffer(w,c.id),{birdId:c.id,ready:false,available:true,label:'おうちに招く'});
 for(const id of [stranger.id,b.id])assert.equal(inviteIndependentFamily(w,id,economyToken(w)).changed,false);
 assert.equal(inviteIndependentFamily(w,c.id,{...economyToken(w),revision:w.revision-1}).changed,false);
 assert.deepEqual(w,before);
 const returned=inviteIndependentFamily(w,c.id,economyToken(w));
 assert.equal(returned.ready,true);assert.equal(returned.changed,true);
 assert.equal(w.birds.at(-1),c);assert.equal(w.archive.length,0);
 assert.equal(c.home,'visitor');assert.equal(w.events.at(-1).kind,'revisit');
 const restored=structuredClone(w),back=restored.birds.pop(),old=before.archive[0];
 for(const key of ['home','action','arrivedTick','memories'])back[key]=old[key];restored.archive.push(back);
 for(const key of ['revision','events','nextEvent'])restored[key]=before[key];
 assert.deepEqual(restored,before);
 const visiting=structuredClone(w);
 assert.equal(inviteIndependentFamily(w,c.id,economyToken(w)).changed,false);assert.deepEqual(w,visiting);
 assert.ok(homeCompanionCandidates(w,c).some(x=>x.id===a.id));
 assert.ok(homeCompanionCandidates(w,a).some(x=>x.id===c.id));
 const result=inviteHomeCompanion(w,c.id,a.id,economyToken(w),'toy:toy-sky-cozy');
 assert.equal(result.topic,'play');assert.match(result.answer,/また会えたね。木のはしごで、そらは そっと見ていた/);
 assert.equal(c.action.kind,'rest');assert.equal(a.action.kind,'explore');
 const e=w.events.at(-1);assert.deepEqual(e.ids,[c.id,a.id]);assert.equal(e.condition,'再会：おもちゃ：木のはしご');assert.equal(eventText(w,e),result.answer);
 assert.equal(c.relations[a.id].meetings,1);assert.equal(a.relations[c.id].meetings,1);
 const card=gameCardSeed(w,c,e);assert.equal(card.title,'木のはしごでまた会えた日');assert.deepEqual(card.toyMemory,{name:'木のはしご',reactions:['そっと見ていた','たんけん']});assert.deepEqual(card.birds.map(x=>x.name),[c.name,a.name]);
 const played=structuredClone(w);assert.equal(inviteHomeCompanion(w,a.id,c.id,economyToken(w),'toy:toy-sky-cozy').reason,'together');assert.deepEqual(w,played);
 for(const k of ['journal','economy','seed','clock','tick','decor','adoption','lifecycle','archive'])assert.deepEqual(w[k],visiting[k],k);
 assert.deepEqual(w.events.slice(0,-1),visiting.events);
 assert.deepEqual(validateWorld(JSON.parse(JSON.stringify(w))),w);
 assert.equal(dismissHomeFriend(w,c.id,economyToken(w),NOW).changed,true);
 assert.equal(familyReunionOffer(w,c.id).available,true);
 assert.equal(inviteIndependentFamily(w,c.id,economyToken(w)).changed,true);
});

test('reunion refuses a full visiting room, unavailable location and a saturated event counter without altering saves',()=>{
 const w=family(),[a,b,c]=w.birds;c.stage='adult';for(let i=0;i<3;i++)createBird(w,{home:'resident'});
 assert.equal(acceptIndependence(w,[c.id],economyToken(w),NOW).changed,true);
 for(const scenario of ['away','garden','hostile','full','saturated']){
  const x=structuredClone(w);
  if(scenario==='away')x.field.place='park';
  if(scenario==='garden')x.encounters.garden.open=true;
  if(scenario==='hostile')x.encounters.raptor.active={hostile:true};
  if(scenario==='full')for(let i=0;i<6;i++)createBird(x,{home:'visitor'});
  if(scenario==='saturated')x.nextEvent=Number.MAX_SAFE_INTEGER;
  const before=structuredClone(x);assert.equal(inviteIndependentFamily(x,c.id,economyToken(x)).changed,false,scenario);assert.deepEqual(x,before,scenario);
 }
});
