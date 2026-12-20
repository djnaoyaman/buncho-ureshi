import test from 'node:test';
import assert from 'node:assert/strict';
import {createBird,validateWorld,serializeWorld,parseSave,economyToken,homeDiscoveryChoices,inviteHomeDiscovery,eventText,homeFamilyDiscoveryChoices,inviteFamilyDiscovery,inviteHomeCompanion} from '../src/engine.js';
import {colorPlayWorld} from './fixtures/color-play.js';
import {encounterSystem} from '../src/encounters.js';
import {startExpedition,chooseExpedition,completeExpedition,expeditionToken} from '../src/garden-expedition.js';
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
function family(){
 const w=discovered(discovered(colorPlayWorld(),'brook','listen'),'flower','look');
 const a=w.birds[0],b=createBird(w,{home:'resident',sex:'male',name:'ゆき'}),c=createBird(w,{home:'resident',name:'そら',stage:'juvenile',parents:[a.id,b.id],generation:1});
 a.partner=b.id;b.partner=a.id;a.pairTick=b.pairTick=w.tick;
 a.preference='おしゃべり';a.personality={curiosity:55,sociability:80,caution:10};
 c.preference='静かな枝';c.personality={curiosity:30,sociability:30,caution:60};
 for(const x of [a,b,c]){x.needs.food=x.needs.energy=90;x.needs.play=30;}
 validateWorld(w);return w;
}
const shared=path=>'family-discovery:expedition-'+path;
const share=(w,a,c,path)=>inviteHomeCompanion(w,a.id,c.id,economyToken(w),shared(path));
test('a child inherits only a remembered observation, with actual distinct actions and one durable relationship gain',()=>{
 const w=family(),[a,b,c]=w.birds;
 assert.deepEqual(homeFamilyDiscoveryChoices(w,a),[]);
 const original=structuredClone(w);
 assert.equal(share(w,a,c,'brook').reason,'unavailable');assert.deepEqual(w,original);
 assert.equal(invite(w,a,'brook').topic,'play');
 assert.deepEqual(homeFamilyDiscoveryChoices(w,a),[{choice:shared('brook'),label:'みずの リズム',children:[c.id]}]);
 const before=structuredClone(w);
 assert.equal(share(w,a,b,'brook').reason,'unavailable');
 assert.equal(share(w,a,c,'flower').reason,'unavailable');
 assert.deepEqual(w,before);
 const r=share(w,a,c,'brook'),e=w.journal.at(-1);
 assert.equal(r.topic,'play');assert.equal(r.answer,eventText(w,e));
 assert.deepEqual(e.ids,[a.id,c.id]);assert.equal(e.kind,'family-garden-memory');
 assert.deepEqual(a.action,{kind:'talk',target:c.id,startedTick:w.tick});
 assert.deepEqual(c.action,{kind:'rest',target:a.id,startedTick:w.tick});
 assert.equal(a.relations[c.id].trust,12);assert.equal(c.relations[a.id].affection,12);
 const normalized=structuredClone(w);
 for(const key of ['nextEvent','revision','journal'])normalized[key]=before[key];
 for(const i of [0,2])for(const key of ['action','relations','mood','needs'])normalized.birds[i][key]=before.birds[i][key];
 assert.deepEqual(normalized,before);
 assert.deepEqual(w.journal.slice(0,-1),before.journal);
 assert.deepEqual(parseSave(serializeWorld(w)),w);
 for(const x of [a,c]){
  const seed=gameCardSeed(w,x,e),art=makeStudioTemplate(2,seed);
  assert.deepEqual(seed.birds.map(b=>b.id),[a.id,c.id]);assert.equal(validateStudioState(art),true);
  assert.deepEqual(art.items.filter(o=>o.kind==='bird').map(o=>o.birdStage),['adult','juvenile']);
  for(const reaction of e.result.split('／'))assert.ok(art.items.some(o=>o.kind==='text'&&o.text===reaction));
  assert.ok(renderDiaryPaper(w,{birdId:x.id}).includes('data-game-event-art="'+e.id+'"'));
 }
 const saved=structuredClone(w);for(let i=0;i<20;i++)assert.equal(share(w,a,c,'brook').topic,'play');
 w.revision=saved.revision;assert.deepEqual(w,saved);
});
test('another generation can pass on an inherited memory without inventing an individual discovery',()=>{
 const w=family(),[a,b,c]=w.birds;
 c.stage='adult';c.sex='female';const d=createBird(w,{home:'resident',sex:'male',name:'あお',generation:0});
 const g=createBird(w,{home:'resident',name:'もも',stage:'juvenile',parents:[c.id,d.id],generation:2});
 g.needs.food=g.needs.energy=90;
 assert.equal(invite(w,a,'flower').topic,'play');assert.equal(share(w,a,c,'flower').topic,'play');
 assert.deepEqual(homeFamilyDiscoveryChoices(w,c),[{choice:shared('flower'),label:'はなびらの もよう',children:[g.id]}]);
 const busy=structuredClone(w);assert.equal(share(w,c,g,'flower').reason,'busy');assert.deepEqual(w,busy);
 a.action={kind:'rest',target:null,startedTick:w.tick};c.action={kind:'rest',target:null,startedTick:w.tick};
 assert.equal(share(w,c,g,'flower').topic,'play');assert.deepEqual(w.journal.at(-1).ids,[c.id,g.id]);
 assert.deepEqual(parseSave(serializeWorld(w)),w);
 for(const edit of [
  x=>x.journal.at(-1).ids=[b.id,g.id],
  x=>x.journal.at(-1).result='知らない反応／知らない反応',
  x=>x.journal.at(-1).condition='庭の思い出：brook:listen',
  x=>x.journal[x.journal.length-2].ids=[a.id,b.id],
  x=>{const e=x.journal.at(-1);x.journal.push({...e,id:'e'+x.nextEvent++});},
 ]){const tampered=structuredClone(w);edit(tampered);assert.throws(()=>validateWorld(tampered));}
});
test('a tired, hungry, nesting, unrelated or stale target does not lose anything',()=>{
 const w=family(),[a,b,c]=w.birds;invite(w,a,'brook');
 assert.equal(inviteFamilyDiscovery(w,a.id,c.id,shared('brook'),{...economyToken(w),revision:w.revision-1}).reason,'stale');
 for(const [field,value] of [['food',10],['energy',10]]){
  c.needs[field]=value;const before=structuredClone(w);assert.equal(share(w,a,c,'brook').reason,'rest');assert.deepEqual(w,before);c.needs[field]=90;
 }
 c.action={kind:'nest',target:null,startedTick:w.tick};let before=structuredClone(w);assert.equal(share(w,a,c,'brook').reason,'rest');assert.deepEqual(w,before);
 c.action={kind:'rest',target:null,startedTick:w.tick};c.stage='chick';before=structuredClone(w);assert.equal(share(w,a,c,'brook').reason,'unavailable');assert.deepEqual(w,before);
});
