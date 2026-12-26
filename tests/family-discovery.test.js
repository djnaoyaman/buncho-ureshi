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

test('art from real garden memories follows exact participants across studio save and room placement, without extra rewards',async()=>{
 const {writeRoomArt,readRoomArt,ROOM_ART_KEY}=await import('../src/room-art.js');
 const {homeArtPlan,homeArtInterest,inviteHomeArt,roomArtMemoryReference,roomArtMemory}=await import('../src/home-care-response.js');
 const w=family(),[a,b,c]=w.birds;
 invite(w,a,'brook');const personal=w.journal.at(-1);
 share(w,a,c,'brook');const sharedEvent=w.journal.at(-1);
 const ref=roomArtMemoryReference(w,sharedEvent);
 assert.deepEqual(ref,{worldId:w.worldId,eventId:sharedEvent.id,at:sharedEvent.at,ids:[a.id,c.id]});
 assert.equal(roomArtMemoryReference(w,{...sharedEvent}),null);
 const seed={...gameCardSeed(w,a,sharedEvent),memory:ref},draft=makeStudioTemplate(2,seed);
 assert.deepEqual(draft.memory,ref);assert.equal(validateStudioState(JSON.parse(JSON.stringify(draft))),true);
 assert.equal(makeStudioTemplate(0,seed).memory,undefined);
 assert.equal(makeStudioTemplate(2,{...seed,memory:{...ref,ids:[]}}).memory,undefined);
 assert.equal(makeStudioTemplate(2,gameCardSeed(w,a,personal)).memory,undefined);
 assert.equal(validateStudioState({...draft,memory:{...ref,eventId:'<bad>'}}),false);
 const frame={version:1,id:'synthetic-family',theme:'quiet',image:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/Xl8AAAAASUVORK5CYII=',memory:draft.memory};
 const values=new Map(),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
 assert.equal(writeRoomArt(storage,frame),true);assert.deepEqual(readRoomArt(storage),frame);
 values.set(ROOM_ART_KEY,JSON.stringify({...frame,memory:{garbage:true}}));
 assert.deepEqual(readRoomArt(storage),Object.fromEntries(Object.entries(frame).filter(([k])=>k!=='memory')));
 Object.assign(b.personality,a.personality);b.preference=a.preference;
 for(const bird of [a,b,c])bird.action={kind:'rest',target:null,startedTick:w.tick};
 const before=structuredClone(w);
 assert.equal(homeArtInterest(w,a,'quiet',ref),2700);assert.equal(homeArtInterest(w,b,'quiet',ref),null);
 assert.equal(homeArtPlan(w,a,frame).action,'talk');assert.equal(homeArtPlan(w,b,frame).action,'rest');
 assert.equal(homeArtPlan(w,c,frame).action,'rest');assert.match(homeArtPlan(w,c,frame).answer,/おぼえてるよ/);
 assert.doesNotMatch(homeArtPlan(w,b,frame).answer,/おぼえてるよ/);
 for(const invalid of [{...ref,worldId:'other-home'},{...ref,at:ref.at+1},{...ref,ids:[b.id,c.id]},{...ref,eventId:personal.id}]){
  assert.equal(roomArtMemory(w,a,invalid),null);assert.equal(homeArtPlan(w,a,{...frame,memory:invalid}).action,'rest');
 }
 assert.deepEqual(w,before);
 const r=inviteHomeArt(w,a.id,frame,economyToken(w));
 assert.equal(r.gemAward,0);assert.equal(r.goldAward,0);assert.equal(r.careChanged,false);
 before.birds[0].action={kind:'talk',target:null,startedTick:w.tick};before.revision++;
 assert.deepEqual(w,before);assert.deepEqual(parseSave(serializeWorld(w)),w);
 a.needs.energy=20;assert.equal(homeArtPlan(w,a,frame).action,'rest');
 const p=roomArtMemoryReference(w,personal);assert.equal(roomArtMemory(w,a,p).action,'talk');assert.equal(roomArtMemory(w,c,p),null);
});

test('two actual family discovery participants can choose to look together; no third bird, repeated gain or busy interruption',async()=>{
 const {homeArtCompanions,inviteHomeArtTogether,roomArtMemoryReference}=await import('../src/home-care-response.js');
 const w=family(),[a,b,c]=w.birds;
 invite(w,a,'brook');share(w,a,c,'brook');
 const memory=roomArtMemoryReference(w,w.journal.at(-1));
 const art={version:1,id:'synthetic-shared',theme:'quiet',image:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/Xl8AAAAASUVORK5CYII=',memory};
 const idle=()=>{for(const x of [a,b,c])x.action={kind:'rest',target:null,startedTick:w.tick};};
 idle();(await import('../src/engine.js')).renameBird(w,b.id,a.name);
 assert.deepEqual(homeArtCompanions(w,a,art).map(x=>x.id),[c.id]);
 assert.deepEqual(homeArtCompanions(w,c,art).map(x=>x.id),[a.id]);
 assert.deepEqual(homeArtCompanions(w,b,art),[]);
 const before=structuredClone(w);
 assert.equal(inviteHomeArtTogether(w,a.id,b.id,art,economyToken(w)).reason,'unavailable');
 assert.equal(inviteHomeArtTogether(w,a.id,c.id,art,{...economyToken(w),revision:w.revision-1}).reason,'stale');
 assert.deepEqual(w,before);
 const r=inviteHomeArtTogether(w,a.id,c.id,art,economyToken(w));
 assert.equal(r.topic,'play');assert.equal(r.gemAward,0);assert.equal(r.goldAward,0);assert.equal(r.careChanged,false);
 before.revision++;before.birds[0].action={kind:'talk',target:c.id,startedTick:w.tick};before.birds[2].action={kind:'rest',target:a.id,startedTick:w.tick};
 assert.deepEqual(w,before);validateWorld(w);
 assert.equal(inviteHomeArtTogether(w,a.id,c.id,art,economyToken(w)).reason,'unavailable');assert.deepEqual(w,before);
 idle();c.needs.energy=39;assert.deepEqual(homeArtCompanions(w,a,art),[]);c.needs.energy=90;
 c.personality.caution=99;c.relations[a.id].trust=0;c.relations[a.id].meetings=0;
 assert.deepEqual(homeArtCompanions(w,a,art),[]);
});

test('real family growth milestones depict the actual parent and child, without inventing pre-hatch memories',async()=>{
 const {advanceTicks,growthDuration}=await import('../src/engine.js');
 const {roomArtMemoryReference,roomArtMemory,homeArtPlan,homeArtCompanions,inviteHomeArtTogether}=await import('../src/home-care-response.js');
 const w=colorPlayWorld(),a=w.birds[0],b=createBird(w,{home:'resident',sex:'male'}),c=createBird(w,{home:'resident',stage:'egg',parents:[a.id,b.id],generation:1}),outsider=createBird(w,{home:'resident'});
 c.growthPace='legacy';w.paused=false;
 for(let i=0;i<3;i++)advanceTicks(w,growthDuration(c));
 w.paused=true;assert.equal(c.stage,'adult');
 const event=w.journal.find(e=>e.kind==='hatch'&&e.ids[0]===c.id);assert.ok(event);
 for(const bird of [a,b,c,outsider]){bird.action={kind:'rest',target:null,startedTick:w.tick};bird.needs.food=bird.needs.energy=90;bird.personality={curiosity:80,sociability:60,caution:20};bird.preference='探検';}
 const memory=roomArtMemoryReference(w,event);
 assert.deepEqual(memory.ids,[c.id,a.id,b.id]);assert.equal(roomArtMemory(w,outsider,memory),null);
 const state=makeStudioTemplate(2,{...gameCardSeed(w,c,event),memory});assert.equal(validateStudioState(state),true);assert.deepEqual(state.memory,memory);
 assert.equal(makeStudioTemplate(0,{...gameCardSeed(w,c,event),memory}).memory,undefined);
 const art={version:1,id:'synthetic-hatch',theme:'friends',image:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/Xl8AAAAASUVORK5CYII=',memory};
 assert.match(homeArtPlan(w,c,art).answer,/うまれた 日/);assert.doesNotMatch(homeArtPlan(w,c,art).answer,/おぼえてる/);
 assert.match(homeArtPlan(w,a,art).answer,/ひなが かえった日/);assert.doesNotMatch(homeArtPlan(w,outsider,art).answer,/ひなが|うまれた/);
 assert.deepEqual(homeArtCompanions(w,c,art).map(x=>x.id),[a.id,b.id]);
 const before=structuredClone(w),r=inviteHomeArtTogether(w,c.id,a.id,art,economyToken(w));assert.equal(r.topic,'play');before.revision++;
 before.birds.find(x=>x.id===c.id).action={kind:'explore',target:a.id,startedTick:w.tick};
 before.birds.find(x=>x.id===a.id).action={kind:'explore',target:c.id,startedTick:w.tick};
 assert.deepEqual(w,before);assert.deepEqual(parseSave(serializeWorld(w)),w);
});

test('real shared artwork compares both observations with distinct reactions and preserves the full save',async()=>{
 const {revisitExpedition}=await import('../src/garden-expedition.js');
 const {homeArtComparison,inviteHomeArtTogether,roomArtMemoryReference}=await import('../src/home-care-response.js');
 const w=family(),[a,b,c]=w.birds;
 invite(w,a,'brook');share(w,a,c,'brook');
 const ref=roomArtMemoryReference(w,w.journal.at(-1));
 const art={version:1,id:'synthetic-compare',theme:'quiet',image:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/Xl8AAAAASUVORK5CYII=',memory:ref};
 for(const x of [a,b,c])x.action={kind:'rest',target:null,startedTick:w.tick};
 assert.deepEqual(homeArtComparison(w,a,art),[]);
 let before=structuredClone(w);
 assert.equal(inviteHomeArtTogether(w,a.id,c.id,art,economyToken(w),'look').reason,'unavailable');
 assert.deepEqual(w,before);
 w.paused=false;
 encounterSystem.selectGarden(w,'komorebi',expeditionToken(w));
 assert.equal(revisitExpedition(w,'expedition-brook',expeditionToken(w)).changed,true);
 encounterSystem.leaveGarden(w,expeditionToken(w));w.paused=true;
 assert.deepEqual(homeArtComparison(w,a,art).map(o=>o.approach),['listen','look']);
 assert.deepEqual(homeArtComparison(w,b,art),[]);
 const stale=economyToken(w);
 before=structuredClone(w);
 let result=inviteHomeArtTogether(w,a.id,c.id,art,stale,'listen');
 assert.equal(result.topic,'play');assert.match(result.answer,/リズムに あわせて ぴぴっ.*耳をすませた/);
 before.revision++;before.birds[0].action={kind:'talk',target:null,startedTick:w.tick};
 assert.deepEqual(w,before);
 assert.equal(inviteHomeArtTogether(w,a.id,c.id,art,stale,'look').reason,'stale');
 assert.equal(inviteHomeArtTogether(w,a.id,b.id,art,economyToken(w),'look').reason,'unavailable');
 assert.deepEqual(w,before);
 result=inviteHomeArtTogether(w,a.id,c.id,art,economyToken(w),'look');
 assert.equal(result.topic,'play');assert.match(result.answer,/近づいて もようを 見た.*じっと もようを ながめた/);
 before.revision++;before.birds[0].action.kind='explore';
 assert.deepEqual(w,before);assert.deepEqual(parseSave(serializeWorld(w)),w);
});

test('a single bird can compare its old framed memory of two actual discoveries, including a tired reply',async()=>{
 const {revisitExpedition}=await import('../src/garden-expedition.js');
 const {homeArtComparison,inviteHomeArt,roomArtMemoryReference}=await import('../src/home-care-response.js');
 const {rememberArtGesture,hasArtGesture}=await import('../src/engine.js');
 const w=discovered(colorPlayWorld(),'brook','listen'),a=w.birds[0];
 a.personality={curiosity:55,sociability:80,caution:10};a.preference='おしゃべり';
 a.needs.food=a.needs.energy=90;
 assert.equal(invite(w,a,'brook').topic,'play');
 const memory=roomArtMemoryReference(w,w.journal.at(-1));
 const art={version:1,id:'solo-old-frame',theme:'quiet',image:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/Xl8AAAAASUVORK5CYII=',memory};
 assert.deepEqual(homeArtComparison(w,a,art),[]);
 const old=structuredClone(w);
 assert.equal(inviteHomeArt(w,a.id,art,economyToken(w),'look').reason,'unavailable');
 assert.deepEqual(w,old);
 w.paused=false;encounterSystem.selectGarden(w,'komorebi',expeditionToken(w));
 assert.equal(revisitExpedition(w,'expedition-brook',expeditionToken(w)).changed,true);
 encounterSystem.leaveGarden(w,expeditionToken(w));w.paused=true;
 const expected=structuredClone(w),first=economyToken(w);
 for(const [approach,action,answer] of [['listen','talk',/リズムに あわせて ぴぴっ/],['look','explore',/近づいて もようを 見た/]]){
  const result=inviteHomeArt(w,a.id,art,economyToken(w),approach);
  assert.equal(result.topic,'play');assert.match(result.answer,answer);
  expected.revision++;expected.birds[0].action={kind:action,target:null,startedTick:w.tick};
  assert.deepEqual(w,expected);
 }
 assert.equal(inviteHomeArt(w,a.id,art,first,'look').reason,'stale');
 assert.equal(inviteHomeArt(w,a.id,{...art,memory:{...memory,at:memory.at+1}},economyToken(w),'look').reason,'unavailable');
 assert.deepEqual(w,expected);
 a.needs.energy=25;expected.birds[0].needs.energy=25;
 const resting=inviteHomeArt(w,a.id,art,economyToken(w),'look');
 assert.match(resting.answer,/そばで ひとやすみした/);
 expected.revision++;expected.birds[0].action={kind:'rest',target:null,startedTick:w.tick};
 assert.deepEqual(w,expected);assert.deepEqual(parseSave(serializeWorld(w)),w);

 const moment=resting.artGesture,saveToken=economyToken(w);
 assert.deepEqual(moment.actions,['tired']);
 assert.equal(rememberArtGesture(w,{...moment,worldId:'elsewhere'},saveToken),false);
 assert.equal(rememberArtGesture(w,{...moment,sourceId:'e999999'},saveToken),false);
 assert.equal(rememberArtGesture(w,{...moment,actions:['talk']},saveToken),false);
 assert.equal(rememberArtGesture(w,{...moment,at:moment.at+1},saveToken),false);
 assert.deepEqual(w,expected);
 assert.equal(rememberArtGesture(w,moment,saveToken),true);
 const entry=w.journal.at(-1);
 assert.deepEqual(entry.data,{sourceId:memory.eventId,approach:'look',actions:['tired']});
 assert.match(eventText(w,entry),/そばで ひとやすみした/);
 assert.deepEqual(w.journal.slice(0,-1),expected.journal);
 expected.journal.push(entry);expected.nextEvent++;expected.revision++;
 assert.deepEqual(w,expected);
 assert.equal(hasArtGesture(w,moment),true);
 assert.equal(rememberArtGesture(w,moment,economyToken(w)),false);
 assert.equal(rememberArtGesture(w,moment,saveToken),false);
 assert.deepEqual(parseSave(serializeWorld(w)),expected);
 const edited=structuredClone(w);edited.journal.at(-1).data.sourceId='e999999';
 assert.throws(()=>validateWorld(edited),/絵を見たしぐさ|大切な日記の家族/);
 const duplicate=structuredClone(w);
 duplicate.journal.push({...structuredClone(entry),id:'e'+duplicate.nextEvent++});
 assert.throws(()=>validateWorld(duplicate),/絵を見たしぐさ/);
});

test('a saved family reaction only replays with the matching art and the two actual birds',async()=>{
 const {revisitExpedition}=await import('../src/garden-expedition.js');
 const {canReplayArtGesture,replayArtGesture,inviteHomeArtTogether,roomArtMemoryReference}=await import('../src/home-care-response.js');
 const {rememberArtGesture}=await import('../src/engine.js');
 const w=family(),[a,b,c]=w.birds;
 invite(w,a,'brook');share(w,a,c,'brook');
 const memory=roomArtMemoryReference(w,w.journal.at(-1));
 const frame={version:1,id:'synthetic-replay',theme:'quiet',image:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/Xl8AAAAASUVORK5CYII=',memory};
 for(const bird of [a,b,c])bird.action={kind:'rest',target:null,startedTick:w.tick};
 w.paused=false;encounterSystem.selectGarden(w,'komorebi',expeditionToken(w));
 assert.equal(revisitExpedition(w,'expedition-brook',expeditionToken(w)).changed,true);
 encounterSystem.leaveGarden(w,expeditionToken(w));w.paused=true;
 const old=inviteHomeArtTogether(w,a.id,c.id,frame,economyToken(w),'listen');
 assert.equal(rememberArtGesture(w,old.artGesture,economyToken(w)),true);
 const note=w.journal.at(-1);
 c.preference='おしゃべり';c.personality={curiosity:30,sociability:80,caution:10};
 const before=structuredClone(w);
 assert.equal(canReplayArtGesture(w,note,frame),true);
 assert.equal(canReplayArtGesture(w,note,{...frame,memory:{...memory,worldId:'wrong'}}),false);
 assert.equal(replayArtGesture(w,note.id,{...frame,memory:{...memory,eventId:'e999999'}},economyToken(w)),null);
 assert.equal(replayArtGesture(w,note.id,frame,{...economyToken(w),revision:w.revision-1}).reason,'stale');
 assert.deepEqual(w,before);
 const result=replayArtGesture(w,note.id,frame,economyToken(w));
 assert.deepEqual(result.artGesture.actions,['talk','talk']);
 assert.deepEqual(note.data.actions,['talk','rest']);
 before.revision++;before.birds[2].action={kind:'talk',target:null,startedTick:w.tick};
 assert.deepEqual(w,before);assert.deepEqual(parseSave(serializeWorld(w)),w);
 c.needs.energy=25;
 const tired=structuredClone(w);
 assert.equal(replayArtGesture(w,note.id,frame,economyToken(w)),null);
 assert.deepEqual(w,tired);
});
