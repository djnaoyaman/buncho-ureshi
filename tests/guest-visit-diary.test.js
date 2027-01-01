import {createLegacyEdWorld as createWorld} from './fixtures/legacy-ed-world.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createBird,validateWorld,serializeWorld,parseSave,economyToken,
  renameBird,chooseFamilyProtagonist,prepareWorldReplacement,advanceTicks} from '../src/engine.js';
import {encounterSystem} from '../src/encounters.js';
import {accidentLifeBird} from '../src/life-care.js';
import {guestToken,commitGuestChoice} from '../src/guest-journey.js';
import {guestMemoryCandidate} from '../src/guest-friend-story.js';
import {GUEST_HOMES,GUEST_HOUSE_KEYS,GUEST_BIRDS} from '../src/guest-friend-story-data.js';
import {guestVisitDiaryProjection,renderGuestVisitDiary} from '../src/guest-visit-diary.js';
import {renderDiaryPaper} from '../src/diary-paper.js';
const NOW=Date.UTC(2026,11,31),START_SEED=42;

function scenario(world=createWorld(NOW,START_SEED),residentId='b1'){
 let w=parseSave(serializeWorld(world)),ui={panel:'friends',selected:residentId,view:1,now:NOW,busy:false,crowPending:false,pendingReturn:false};
 function act(key,guestAction,extra={}){
   const tok=guestToken(w,ui,{dataset:{guestKey:key,guestAction,...extra}});
   const result=commitGuestChoice(w,tok,ui);
   assert.ok(result,`${key}/${guestAction}/${residentId}`);
   w=parseSave(serializeWorld(result.world));ui.view++;
 }
 function meet(key,playIndex=0,choice='watch'){
   const cue=GUEST_HOMES[key].cues[playIndex],prior=guestVisitDiaryProjection(w,residentId);
   act(key,'meet',{guestDestination:key});ui.panel='outdoors';
   act(key,'meet',{guestCue:cue.id});
   assert.deepEqual(guestVisitDiaryProjection(w,residentId),prior);
   act(key,'garden-play',{guestCue:cue.id,guestChoice:choice});
   assert.ok(encounterSystem.leaveGarden(w,economyToken(w)).changed);
   w=parseSave(serializeWorld(w));ui.panel='friends';ui.view++;
 }
 function arrive(key){act(key,'visit',{guestDestination:key});ui.panel='friend-visit';}
 function play(key,index,choice){act(key,'home-play',{guestPlay:GUEST_HOMES[key].plays[index].id,guestChoice:choice});}
 function back(key){act(key,'return');ui.panel='friends';}
 return {meet,arrive,play,back,world:()=>w};
}
function completed(key,index,choice,world,id='b1'){
 const s=scenario(world,id);s.meet(key,index);s.arrive(key);s.play(key,index,choice);s.back(key);return s;
}
const escrow=v=>JSON.stringify(v);
function freezeTree(v){if(v&&typeof v==='object'&&!Object.isFrozen(v)){for(const item of Object.values(v))freezeTree(item);Object.freeze(v);}return v;}
function sameBytes(w,fn){const before=serializeWorld(w),any=fn();assert.equal(serializeWorld(w),before);return any;}

// No namespace written to legacy/main v26 saves or before a committed home play.
test('ordinary v26 world has no new namespace, no empty UI and byte-identical save',()=>{
 const w=createWorld(NOW,START_SEED);
 assert.equal(Object.hasOwn(w,'guestFriendships'),false);
 const old=renderDiaryPaper(w);
 sameBytes(w,()=>{assert.deepEqual(guestVisitDiaryProjection(w),[]);assert.equal(renderGuestVisitDiary(w),'');
  assert.equal(renderDiaryPaper(w,{otherMemories:renderGuestVisitDiary(w)}),old);});
});
for(const key of GUEST_HOUSE_KEYS){
 test(key+' no diary record for invitation, arrival or visit without a choice',()=>{
   const s=scenario();s.meet(key);s.arrive(key);
   assert.deepEqual(guestVisitDiaryProjection(s.world()),[]);
   assert.equal(renderGuestVisitDiary(s.world()),'');
   s.back(key);assert.deepEqual(guestVisitDiaryProjection(s.world()),[]);
 });
 for(let i=0;i<2;i++)for(const choice of ['together','watch']){
  const home=GUEST_HOMES[key],play=home.plays[i];
  test(key+' '+play.id+' '+choice+' exact committed memory and immutable projection',()=>{
    const s=scenario();s.meet(key,i);s.arrive(key);s.play(key,i,choice);
    const active=s.world(),r=guestVisitDiaryProjection(active,'b1');
    assert.equal(r.length,1); const m=r[0],stored=guestMemoryCandidate(active,active.guestFriendships,key,'b1');
    assert.deepEqual([m.memoryKey,m.worldId,m.householdId,m.residentId,m.guestIds,m.speaker.id,m.playId,m.choice,m.tick,m.visitNo],
      [stored.memoryKey,stored.worldId,stored.householdId,stored.residentIds[0],stored.guestIds,stored.speakerId,stored.playId,stored.choice,stored.tick,stored.visitNo]);
    assert.equal(m.choiceLabel,play[choice]);assert.equal(m.playLabel,play.label);
    assert.equal(m.speaker.name,GUEST_BIRDS[play.speakerId].name);
    assert.equal(m.residentDisplayName,active.birds[0].name);
    assert.equal(m.dayLabel,'ゲームの 1日目 0時');
    assert.ok(!('ids' in m));assert.ok(!('at' in m));assert.ok(!('stage' in m));
    // Returned DTOs carry no mutable aliases into the saved state or static data.
    const before=escrow(active);m.guestIds.push('fake');m.speaker.name='fake';m.choice='fake';
    assert.equal(escrow(active),before);assert.equal(guestVisitDiaryProjection(active)[0].choice,choice);
    const html=renderGuestVisitDiary(active,'b1');assert.ok(html.includes(play[choice]));
    assert.ok(!html.includes('data-game-event-art')); assert.ok(!html.includes('data-field-travel'));
    // At rest after return, and after parse/serialize, same committed memory.
    const record=guestVisitDiaryProjection(active,'b1');
    s.back(key);assert.deepEqual(guestVisitDiaryProjection(s.world(),'b1'),record);
    assert.deepEqual(guestVisitDiaryProjection(parseSave(serializeWorld(s.world())),'b1'),record);
    sameBytes(s.world(),()=>{renderDiaryPaper(s.world(),{birdId:'b1',individualMemories:renderGuestVisitDiary(s.world(),'b1')});});
  });
 }
 test(key+' returning without new play preserves earlier choice; real revisit updates only current household',()=>{
   const s=completed(key,0,'watch');const first=guestVisitDiaryProjection(s.world())[0];
   s.arrive(key);s.back(key);
   assert.deepEqual(guestVisitDiaryProjection(s.world()),[first]);
   s.arrive(key);s.play(key,1,'together');s.back(key);
   const next=guestVisitDiaryProjection(s.world())[0];
   assert.equal(next.visitNo,3);assert.equal(next.playId,GUEST_HOMES[key].plays[1].id);
   assert.notEqual(next.memoryKey,first.memoryKey);
 });
}

test('two households remain separate and sort same-tick rows by documented tie-break',()=>{
 const a=completed('cockatiel',0,'watch'),b=completed('finches',1,'together',a.world());
 assert.deepEqual(guestVisitDiaryProjection(b.world()).map(m=>m.householdId),['finches','cockatiel']);
 const before=guestVisitDiaryProjection(b.world()).find(m=>m.householdId==='cockatiel');
 b.arrive('finches');b.play('finches',0,'watch');b.back('finches');
 assert.deepEqual(guestVisitDiaryProjection(b.world()).find(m=>m.householdId==='cockatiel'),before);
});
test('later actual game tick appears first; earlier household keeps its own tick',()=>{
 const a=completed('finches',0,'watch'),w=a.world(),first=guestVisitDiaryProjection(w)[0];
 advanceTicks(w,1,NOW);validateWorld(w);
 const b=completed('cockatiel',1,'together',w),rows=guestVisitDiaryProjection(b.world());
 assert.equal(rows[0].householdId,'cockatiel');assert.equal(rows[0].tick,1);
 assert.equal(rows[0].dayLabel,'ゲームの 1日目 1時');assert.deepEqual(rows[1],first);
});
test('same-name resident and NPC Edo, and two same-name residents, never share a memory',()=>{
 let w=createWorld(NOW,START_SEED);
 const b=createBird(w,{name:'エド',home:'resident',sex:'female'});
 validateWorld(w);
 const a=completed('cockatiel',0,'watch',w,'b1');
 assert.deepEqual(guestVisitDiaryProjection(a.world(),b.id),[]);
 const c=scenario(a.world(),b.id);
 c.meet('finches',1);c.arrive('finches');c.play('finches',1,'together');c.back('finches');
 const rows=guestVisitDiaryProjection(c.world());
 assert.equal(rows.length,2);
 assert.deepEqual(guestVisitDiaryProjection(c.world(),'b1').map(m=>m.householdId),['cockatiel']);
 assert.deepEqual(guestVisitDiaryProjection(c.world(),b.id).map(m=>m.householdId),['finches']);
 for(const id of ['edo-cockatiel','エド','kibi','awa','b99999',''])assert.deepEqual(guestVisitDiaryProjection(c.world(),id),[]);
 const html=renderGuestVisitDiary(c.world());
 assert.ok(html.includes('エド（文鳥・番号 1）'));
 assert.ok(html.includes('エド（文鳥・番号 2）'));
 assert.ok(html.includes('エド（オカメインコ）'));
});
test('genuine same-name successor has no predecessor memory; historical resident and archive retain it',()=>{
 let w=createWorld(NOW,START_SEED),b=createBird(w,{name:'エド',home:'resident',sex:'female'});
 const s=completed('finches',0,'together',w);
 w=s.world();const first=guestVisitDiaryProjection(w,'b1')[0];
 assert.ok(accidentLifeBird(w,'b1',NOW));
 const moved=chooseFamilyProtagonist(w,b.id,{...economyToken(w),fromId:'b1'},NOW);
 assert.equal(moved.changed,true);assert.equal(validateWorld(w).protagonist.birdId,b.id);
 assert.deepEqual(guestVisitDiaryProjection(w,b.id),[]);
 assert.deepEqual(guestVisitDiaryProjection(w,'b1'),[first]);
 const old=w.birds.find(x=>x.id==='b1');
 w.archive.push(old);w.birds=w.birds.filter(x=>x.id!=='b1');w=validateWorld(w);
 assert.deepEqual(guestVisitDiaryProjection(w,b.id),[]);
 assert.deepEqual(guestVisitDiaryProjection(w,'b1'),[first]);
 assert.deepEqual(guestVisitDiaryProjection(w),[first]);
 const next=completed('cockatiel',1,'watch',w,b.id).world();
 assert.deepEqual(guestVisitDiaryProjection(next,'b1'),[first]);
 assert.equal(guestVisitDiaryProjection(next,b.id)[0].householdId,'cockatiel');
 assert.equal(guestVisitDiaryProjection(next).length,2);
});
test('rename shows current label only, escapes hostile characters, preserves stable identity and saved journal',()=>{
 let w=completed('cockatiel',0,'watch').world();
 const before=guestVisitDiaryProjection(w)[0];
 renameBird(w,'b1','<img src=x>&"');
 w=validateWorld(w);
 const memory=guestVisitDiaryProjection(w)[0],oldDiary=renderDiaryPaper(w);
 assert.equal(memory.memoryKey,before.memoryKey);assert.equal(memory.residentDisplayName,'<img src=x>&"');
 assert.equal(memory.choice,before.choice);assert.equal(memory.tick,before.tick);
 const html=renderGuestVisitDiary(w);assert.ok(html.includes('&lt;img src=x&gt;&amp;&quot;'));
 assert.ok(!html.includes('<img src=x>'));
 const old=w.journal.map(e=>({id:e.id,ids:[...e.ids]}));
 const merged=renderDiaryPaper(w,{otherMemories:html});
 assert.ok(merged.includes(html));assert.ok(merged.replace(html,'')===oldDiary);
 assert.deepEqual(w.journal.map(e=>({id:e.id,ids:[...e.ids]})),old);
});
test('native diary full and individual slots retain the original event IDs, rows, deferred state and counts',()=>{
 const w=completed('finches',1,'watch').world();
 sameBytes(w,()=>{
  for(const birdId of [null,'b1'])for(const deferFull of [true,false]){
    const slot=birdId?'individualMemories':'otherMemories',options={birdId,deferFull};
    const before=renderDiaryPaper(w,options),memory=renderGuestVisitDiary(w,birdId);
    const after=renderDiaryPaper(w,{...options,[slot]:memory});
    assert.equal(after.replace(memory,''),before);
    assert.equal((after.match(/data-guest-diary-memory=/g)||[]).length,1);
    assert.ok(!memory.includes('data-game-details="full-diary'));
    const unknown=guestVisitDiaryProjection(w,'b9000');assert.deepEqual(unknown,[]);
  }
 });
});
test('frozen canonical world remains byte-identical and no Date.now/random are used',()=>{
 const w=freezeTree(completed('finches',1,'watch').world()),before=escrow(w);
 const oldNow=Date.now,oldRandom=Math.random;
 try{
   Date.now=()=>{throw new Error('unexpected clock read')};Math.random=()=>{throw new Error('unexpected PRNG')};
   assert.equal(guestVisitDiaryProjection(w).length,1);
   assert.ok(renderGuestVisitDiary(w).includes('あわ'));
 }finally{Date.now=oldNow;Math.random=oldRandom;}
 assert.equal(escrow(w),before);
});
test('world import keeps its own records; other world never borrows by matching bird ID',()=>{
 const a=completed('finches',0,'together').world(),b=createWorld(NOW,909);
 assert.deepEqual(guestVisitDiaryProjection(b,'b1'),[]);
 const imported=prepareWorldReplacement(b,a,NOW,'synthetic-import-f3');
 assert.equal(guestVisitDiaryProjection(imported,'b1')[0].worldId,'synthetic-import-f3');
 assert.equal(guestVisitDiaryProjection(imported,'b1')[0].memoryKey,guestVisitDiaryProjection(a,'b1')[0].memoryKey);
 const bad=structuredClone(a);bad.worldId=b.worldId;
 assert.deepEqual(guestVisitDiaryProjection(bad,'b1'),[]);
 assert.equal(renderGuestVisitDiary(bad),'');
});
const corruptions=[
 ['guest used as resident ID',s=>s.homes.finches[0].birdId='kibi'],
 ['wrong speaker',s=>s.homes.finches[0].lastVisit.speakerId='edo-cockatiel'],
 ['wrong companion',s=>s.homes.finches[0].lastVisit.companionIds=['awa']],
 ['forged household play',s=>s.homes.finches[0].lastVisit.playId='whistle-echo'],
 ['forged choice',s=>s.homes.finches[0].lastVisit.choice='chat'],
 ['future tick',s=>s.homes.finches[0].lastVisit.tick=999999],
 ['missing return',s=>s.seq--],
 ['bad schema',s=>s.homes.finches[0].lastVisit.timestamp=123],
 ['duplicate owner',s=>s.homes.finches.push(structuredClone(s.homes.finches[0]))]
];
for(const [name,corrupt] of corruptions)test('malformed '+name+' is hidden, not repaired or partially read',()=>{
 const w=completed('finches',0,'watch').world();corrupt(w.guestFriendships);
 const before=escrow(w);assert.throws(()=>validateWorld(w));
 assert.deepEqual(guestVisitDiaryProjection(w),[]);assert.equal(renderGuestVisitDiary(w,'b1'),'');
 assert.equal(escrow(w),before);
});

test('bad second household hides all incoming fragments instead of presenting a partially valid record',()=>{
 const s=completed('finches',1,'watch'),w=completed('cockatiel',1,'watch',s.world()).world();
 w.guestFriendships.homes.cockatiel[0].lastVisit.companionIds=['edo-cockatiel'];
 const before=escrow(w);assert.throws(()=>validateWorld(w));
 assert.deepEqual(guestVisitDiaryProjection(w),[]);assert.equal(renderGuestVisitDiary(w,'b1'),'');
 assert.equal(escrow(w),before);
});
test('known bird with no lastVisit does not accidentally fall back to global memories',()=>{
 const w=createWorld(NOW,START_SEED),b=createBird(w,{name:'エド',home:'resident',sex:'female'});
 const final=completed('finches',0,'watch',w).world();
 const diary=renderDiaryPaper(final,{birdId:b.id});
 assert.equal(renderGuestVisitDiary(final,b.id),'');
 assert.equal(renderDiaryPaper(final,{birdId:b.id,individualMemories:renderGuestVisitDiary(final,b.id)}),diary);
 assert.ok(renderGuestVisitDiary(final).includes('きび'));
});

// A real bird ID is necessary but not sufficient for a historical visit.
for(const key of GUEST_HOUSE_KEYS){
  function rejectImpossibleVisit(w){
    const raw=JSON.stringify(w);
    assert.throws(()=>validateWorld(w));
    assert.throws(()=>parseSave(raw));
    assert.deepEqual(guestVisitDiaryProjection(w),[]);
    assert.equal(renderGuestVisitDiary(w),'');
    assert.equal(JSON.stringify(w),raw);
  }
  for(const mode of ['pre-birth','egg','chick']){
    test(key+' rejects impossible visit ownership ('+mode+')',()=>{
      const w=completed(key,0,'watch').world();
      if(mode==='pre-birth')advanceTicks(w,1,NOW);
      const bird=createBird(w,{name:'エド',home:'resident',sex:'female',stage:mode==='pre-birth'?'adult':mode});
      validateWorld(w);
      const row=w.guestFriendships.homes[key][0];
      if(mode==='pre-birth')assert.ok(bird.bornTick>row.lastVisit.tick);
      else assert.equal(bird.stage,mode);
      // Rebind all references so an ID mismatch cannot explain the rejection.
      row.birdId=bird.id;
      for(const mark of [row.meeting,row.invitation,row.lastGarden,row.lastVisit])mark.companionIds=[bird.id];
      rejectImpossibleVisit(w);
    });
  }
  for(const afterDeath of [false,true]){
    test(key+(afterDeath?' rejects play after death':' retains play in the same tick as death after succession'),()=>{
      const w=completed(key,0,'watch').world(),original=guestVisitDiaryProjection(w,'b1');
      assert.equal(original.length,1);
      const next=createBird(w,{name:'エド',home:'resident',sex:'female'});
      accidentLifeBird(w,'b1',NOW);
      assert.equal(chooseFamilyProtagonist(w,next.id,{...economyToken(w),fromId:'b1'},NOW).changed,true);
      advanceTicks(w,1,NOW);
      validateWorld(w);
      const death=w.lifecycle.birds.find(r=>r.birdId==='b1').death;
      assert.equal(original[0].tick,death.tick);
      assert.ok(w.tick>death.tick);
      if(afterDeath){
        w.guestFriendships.homes[key][0].lastVisit.tick=w.tick;
        rejectImpossibleVisit(w);
      }else{
        const restored=parseSave(serializeWorld(w));
        assert.deepEqual(guestVisitDiaryProjection(restored,'b1'),original);
        assert.deepEqual(guestVisitDiaryProjection(restored,next.id),[]);
      }
    });
  }
}

