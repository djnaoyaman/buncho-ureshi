import test from 'node:test';
import assert from 'node:assert/strict';
import {createBird,validateWorld,serializeWorld,parseSave,economyToken,homeDiscoveryChoices,inviteHomeDiscovery,eventText} from '../src/engine.js';
import {colorPlayWorld} from './fixtures/color-play.js';
import {encounterSystem} from '../src/encounters.js';
import {startExpedition,chooseExpedition,completeExpedition,revisitExpedition,expeditionToken} from '../src/garden-expedition.js';
import {gameCardSeed,renderDiaryPaper} from '../src/diary-paper.js';
import {makeStudioTemplate,validateStudioState} from '../src/studio.js';
function discovered(w,path,approach){
 w.paused=false;encounterSystem.selectGarden(w,'komorebi',expeditionToken(w));
 const actors=w.encounters.gardenFriends.regulars.slice(0,2);
 actors.forEach(r=>r.lastInteractionTick=w.tick);
 assert.equal(startExpedition(w,path,actors.map(r=>r.id),expeditionToken(w)).changed,true);
 assert.equal(chooseExpedition(w,approach,expeditionToken(w)).changed,true);
 assert.equal(completeExpedition(w,expeditionToken(w)).changed,true);
 encounterSystem.leaveGarden(w,expeditionToken(w));w.paused=true;
 validateWorld(w);return w;
}
const choice=path=>'discovery:expedition-'+path;
const invite=(w,b,path)=>inviteHomeDiscovery(w,b.id,choice(path),economyToken(w));
test('listen and look create real distinct activities; three paths use saved observations and each resident has their own reaction',()=>{
 const w=discovered(discovered(colorPlayWorld(),'brook','listen'),'flower','look'),a=w.birds[0],b=createBird(w,{home:'resident',name:a.name});
 a.personality={curiosity:70,sociability:80,caution:10};a.preference='水浴び';b.preference='静かな枝';
 for(const x of [a,b]){x.needs.food=x.needs.energy=90;}
 assert.equal(homeDiscoveryChoices(w,a).length,2);
 const before=structuredClone(w);
 for(const [x,path,kind] of [[a,'brook','talk'],[a,'flower','explore'],[b,'brook','rest']]){
  const r=invite(w,x,path);assert.equal(r.topic,'play');assert.equal(x.action.kind,kind);
  const e=w.journal.at(-1);assert.equal(e.ids[0],x.id);assert.equal(eventText(w,e),r.answer);
  const seed=gameCardSeed(w,x,e);assert.deepEqual(seed.birds.map(y=>y.id),[x.id]);
  const art=makeStudioTemplate(2,seed);assert.equal(validateStudioState(art),true);
  assert.equal(art.items.filter(o=>o.kind==='bird').length,1);
  assert.ok(art.items.some(o=>o.kind==='text'&&o.text===e.result));
  assert.ok(renderDiaryPaper(w,{birdId:x.id}).includes('data-game-event-art="'+e.id+'"'));
 }
 assert.equal(w.journal.length,before.journal.length+3);
 const normalized=structuredClone(w);normalized.journal=before.journal;normalized.nextEvent=before.nextEvent;normalized.revision=before.revision;
 normalized.birds.forEach((x,i)=>{x.action=before.birds[i].action;x.mood=before.birds[i].mood;x.needs.play=before.birds[i].needs.play;});
 assert.deepEqual(normalized,before);
 const saved=parseSave(serializeWorld(w));assert.deepEqual(saved,w);
 const expected=structuredClone(w);for(let i=0;i<15;i++)invite(w,a,'flower');
 w.revision=expected.revision;assert.deepEqual(w,expected);
});
test('unfinished and legacy observations never become invented memories, stale and busy requests are pure',()=>{
 const w=discovered(colorPlayWorld(),'brook','listen'),a=w.birds[0],original=structuredClone(w);
 assert.equal(inviteHomeDiscovery(w,a.id,choice('brook'),{...economyToken(w),revision:w.revision-1}).reason,'stale');
 assert.equal(invite(w,a,'flower').reason,'unavailable');assert.deepEqual(w,original);
 a.needs.food=10;const hungry=structuredClone(w);assert.equal(invite(w,a,'brook').reason,'busy');assert.deepEqual(w,hungry);
 w.expedition.entries[0].approach=null;assert.equal(homeDiscoveryChoices(w,a).length,0);
 delete w.expedition.entries[0].approach;assert.equal(homeDiscoveryChoices(w,a).length,0);
});
test('only a real completed discovery can appear in a new journal entry; existing save and journal round trip unchanged',()=>{
 const w=discovered(colorPlayWorld(),'grove','look'),a=w.birds[0];a.needs.food=90;
 const old=structuredClone(w);assert.deepEqual(parseSave(serializeWorld(old)),old);
 invite(w,a,'grove');
 for(const edit of [
  x=>x.journal.at(-1).condition='庭のはっけん：grove:listen',
  x=>x.journal.at(-1).result='作られた反応',
  x=>x.expedition.entries[0].completedTick=null
 ]){const x=structuredClone(w);edit(x);assert.throws(()=>validateWorld(x));}
 assert.deepEqual(w.journal.slice(0,old.journal.length),old.journal);
});
test('a returning route adds a distinct child-chosen home memory without changing the first discovery or paying again',()=>{
 const w=discovered(colorPlayWorld(),'brook','look'),a=w.birds[0];a.needs.food=a.needs.energy=90;
 w.paused=false;encounterSystem.selectGarden(w,'komorebi',expeditionToken(w));
 const before=structuredClone(w),gold=w.economy.gold,seed=w.seed;
 assert.equal(revisitExpedition(w,'expedition-brook',expeditionToken(w)).changed,true);
 encounterSystem.leaveGarden(w,expeditionToken(w));w.paused=true;
 assert.deepEqual(homeDiscoveryChoices(w,a),[
  {choice:'discovery:expedition-brook',label:'そらの うつった なみ'},
  {choice:'discovery:expedition-brook:listen',label:'みずの リズム'}
 ]);
 const reply=inviteHomeDiscovery(w,a.id,'discovery:expedition-brook:listen',economyToken(w));
 assert.equal(reply.topic,'play');assert.match(reply.answer,/みずの リズム/);
 assert.equal(w.journal.at(-1).condition,'庭のはっけん：brook:listen');
 assert.equal(w.economy.gold,gold);assert.equal(w.seed,seed);
 assert.equal(w.expedition.entries[0].approach,before.expedition.entries[0].approach);
 validateWorld(w);assert.deepEqual(parseSave(serializeWorld(w)),w);
});
