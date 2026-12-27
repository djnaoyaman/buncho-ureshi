import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';
import {createWorld,validateWorld} from '../src/engine.js';
import {encounterSystem} from '../src/encounters.js';
import {startExpedition,chooseExpedition,completeExpedition,expeditionToken} from '../src/garden-expedition.js';
import {expeditionDiscovery,expeditionNarrative,renderExpedition,renderExpeditionDiary} from '../src/garden-expedition-ui.js';
import {renderFinchGarden} from '../src/encounter-ui.js';
import {mountEncounterPanel} from '../src/encounter-controller.js';
function ready(){const w=createWorld(Date.UTC(2026,10,14,8));encounterSystem.selectGarden(w,'komorebi',expeditionToken(w));for(const r of w.encounters.gardenFriends.regulars.slice(0,4))r.lastInteractionTick=w.tick;return w;}
const ids=w=>w.encounters.gardenFriends.regulars.slice(0,2).map(r=>r.id);
const settle=()=>new Promise(r=>setTimeout(r,40));
test('eighteen concrete discoveries and participant order give distinctive stories; prior leaf choice is remembered',()=>{const names=new Set();for(const path of ['brook','grove','flower'])for(const pair of ['chat-chat','chat-play','chat-watch','play-play','play-watch','watch-watch']){const e={path,discovery:`${path}-${pair}`};const d=expeditionDiscovery(e);assert.notEqual(d[0],'ふたりの おもいで');assert.ok(d[1].length>10);names.add(d[0]);}assert.equal(names.size,18);const w=ready();startExpedition(w,'grove',ids(w),expeditionToken(w));const e=w.expedition.entries[0];assert.notEqual(expeditionNarrative(e),expeditionNarrative({...e,actorIds:[...e.actorIds].reverse()}));assert.match(expeditionNarrative({...e,leafMemory:'deliver'}),/とどけた/);assert.match(expeditionNarrative({...e,leafMemory:'display'}),/かざった/);});
test('real host and all CSS keep expedition entrance in foreground, contained, keyboard labeled and phone-sized controls',()=>{const win=new Window();try{win.document.head.innerHTML='<style>'+readFileSync('src/encounter-ui.css','utf8')+readFileSync('src/game.css','utf8')+'</style>';win.document.body.dataset.world='buncho';win.document.body.innerHTML='<div class="game-encounter-host">'+renderFinchGarden(ready())+'</div>';const card=win.document.querySelector('.finch-garden > .expedition-gift');assert.ok(card);const css=win.getComputedStyle(card);assert.equal(css.position,'absolute');assert.equal(css.zIndex,'7');assert.equal(css.touchAction,'pan-y');assert.equal(card.getAttribute('name'),'garden-story');assert.equal(card.querySelectorAll('[data-expedition-start]').length,3);for(const select of card.querySelectorAll('select')){assert.ok(card.querySelector(`label[for="${select.id}"]`));assert.equal(win.getComputedStyle(select).minHeight,'48px');}assert.ok(card.querySelector('ruby rt'));card.open=true;assert.equal(win.getComputedStyle(card).zIndex,'9');assert.equal(win.getComputedStyle(card.querySelector('.garden-story-header')).position,'sticky');assert.equal(win.getComputedStyle(card.querySelector('summary')).display,'none');}finally{win.happyDOM.abort();}});
test('real controller select/start/decline/complete and repeated clicks persist one reward; completed path removed',async()=>{const w=ready(),win=new Window();win.document.body.innerHTML='<div id="root"></div>';const root=win.document.querySelector('#root');const panel=mountEncounterPanel(root,{getWorld:()=>w,initialMode:'garden',transact:async fn=>{fn(w);validateWorld(w);}});try{let card=root.querySelector('.expedition-gift');card.open=true;const before=structuredClone(w);card.querySelector('[data-expedition-later]').click();assert.deepEqual(w,before);assert.equal(card.open,false);card=root.querySelector('.expedition-gift');card.querySelector('[data-expedition-actor="0"]').value=ids(w)[0];card.querySelector('[data-expedition-actor="1"]').value=ids(w)[1];card.querySelector('[data-expedition-start="brook"]').click();await settle();assert.equal(w.expedition.entries.length,1);assert.equal(w.economy.gold,0);assert.equal(root.querySelectorAll('.expedition-gift .leaf-gift-bird').length,2);assert.ok(root.querySelector('.expedition-gift .leaf-gift-right'));assert.equal(root.querySelector('[data-expedition-complete]'),null);root.querySelector('[data-expedition-choice=look]').click();await settle();const oldButton=root.querySelector('[data-expedition-complete]');oldButton.click();oldButton.click();await settle();assert.equal(w.economy.gold,2);assert.equal(w.expedition.entries[0].completedTick,w.tick);assert.equal(root.querySelector('[data-expedition-start="brook"]'),null);assert.ok(root.querySelector('[data-expedition-diary]'));assert.equal(root.querySelector('[data-expedition-start="grove"]'),null);root.querySelector('[data-expedition-next]').click();assert.ok(root.querySelector('[data-expedition-start="grove"]'));assert.match(renderExpeditionDiary(w),/うけとりずみ/);oldButton.click();await settle();assert.equal(w.economy.gold,2);}finally{panel.destroy();win.happyDOM.abort();}});
test('resume in originating garden, no penalties for stopping, and completed collection has no action',()=>{const w=ready();startExpedition(w,'brook',ids(w),expeditionToken(w));encounterSystem.selectGarden(w,'mizukagami',expeditionToken(w));assert.match(renderExpedition(w),/data-expedition-go-garden="komorebi"/);assert.doesNotMatch(renderExpedition(w),/data-expedition-complete/);assert.match(renderExpeditionDiary(w),/data-expedition-go-garden/);encounterSystem.selectGarden(w,'komorebi',expeditionToken(w));chooseExpedition(w,'look',expeditionToken(w));completeExpedition(w,expeditionToken(w));for(const path of ['grove','flower']){startExpedition(w,path,ids(w),expeditionToken(w));chooseExpedition(w,'look',expeditionToken(w));completeExpedition(w,expeditionToken(w));}assert.match(renderExpedition(w),/みっつの たんけん/);assert.doesNotMatch(renderExpedition(w),/data-expedition-(start|complete)/);assert.equal(w.economy.gold,6);});
test('unacquainted birds and interruption explain availability without mutating save',()=>{const w=ready();for(const r of w.encounters.gardenFriends.regulars)r.lastInteractionTick=null;assert.match(renderExpedition(w),/ふたりと こうりゅう/);assert.doesNotMatch(renderExpedition(w),/data-expedition-start/);w.paused=true;const before=structuredClone(w);assert.match(renderExpedition(w),/data-event-status="paused"/);assert.deepEqual(w,before);});

test('diary shortcut opens host without leaving the garden or touching rewards',async()=>{const w=ready(),win=new Window();let opened=0;win.document.body.innerHTML='<div id="root"></div>';const root=win.document.querySelector('#root');const panel=mountEncounterPanel(root,{getWorld:()=>w,initialMode:'garden',onDiary:()=>opened++,transact:async fn=>{fn(w);validateWorld(w);}});try{root.querySelector('[data-expedition-start=brook]').click();await settle();root.querySelector('[data-expedition-choice=listen]').click();await settle();root.querySelector('[data-expedition-complete]').click();await settle();const before=structuredClone(w);root.querySelector('[data-expedition-diary]').click();assert.equal(opened,1);assert.deepEqual(w,before);const source=readFileSync('src/game.js','utf8');
 const handoff=source.slice(source.indexOf('  function openGardenDiary('),source.indexOf('  function currentHomeExchange('));
 assert.match(source,/onDiary:openGardenDiary,/);
 assert.match(handoff,/fieldViewRequest\+\+;cancelCareEffects\(\);setMessage\(''\);sheetOpen=false;panel='diary';/);
 assert.match(handoff,/render\(\);[\s\S]*else focusPanel\(\);/);
 assert.doesNotMatch(handoff,/\b(?:mutate|leaveForHome|travelTo)\(/);}finally{panel.destroy();win.happyDOM.abort();}});

test('illustrated keepsakes vary across 18 memories and the pending choice does not spoil the discovery',async()=>{const {expeditionKeepsakeArt}=await import('../src/garden-expedition-ui.js');const artwork=new Set();for(const path of ['brook','grove','flower'])for(const pair of ['chat-chat','chat-play','chat-watch','play-play','play-watch','watch-watch']){const e={path,discovery:`${path}-${pair}`};artwork.add(expeditionKeepsakeArt(e));assert.match(expeditionKeepsakeArt(e),/role="img" aria-label=/);}assert.equal(artwork.size,18);const w=ready();startExpedition(w,'brook',ids(w),expeditionToken(w));assert.doesNotMatch(renderExpeditionDiary(w),/data-expedition-art/);const listening=structuredClone(w),looking=structuredClone(w);chooseExpedition(listening,'listen',expeditionToken(listening));chooseExpedition(looking,'look',expeditionToken(looking));assert.notEqual(expeditionNarrative(listening.expedition.entries[0]),expeditionNarrative(looking.expedition.entries[0]));assert.match(renderExpedition(listening),/data-expedition-art/);assert.match(renderExpeditionDiary(listening),/data-expedition-art/);});

test('the two observations have different illustrated clues; only the saved choice appears in the diary',async()=>{
 const {expeditionKeepsakeArt}=await import('../src/garden-expedition-ui.js');
 for(const path of ['brook','grove','flower']){
  const w=ready();startExpedition(w,path,ids(w),expeditionToken(w));
  assert.doesNotMatch(renderExpeditionDiary(w),/data-expedition-observation/);
  chooseExpedition(w,'listen',expeditionToken(w));
  const e=w.expedition.entries[0],listen=expeditionKeepsakeArt(e);
  assert.match(listen,/data-expedition-observation="listen"/);
  assert.match(renderExpedition(w),/data-expedition-choice="look">こんどは/);
  chooseExpedition(w,'look',expeditionToken(w));
  const look=expeditionKeepsakeArt(e);
  assert.match(look,/data-expedition-observation="look"/);assert.notEqual(listen,look);
  assert.match(renderExpedition(w),/data-expedition-choice="listen">こんどは/);
  completeExpedition(w,expeditionToken(w));
  const diary=renderExpeditionDiary(w);assert.match(diary,/data-expedition-observation="look"/);assert.doesNotMatch(diary,/data-expedition-observation="listen"/);
  const legacy=structuredClone(e);delete legacy.approach;assert.doesNotMatch(expeditionKeepsakeArt(legacy),/data-expedition-observation/);
 }
});

test('a finished route can be revisited while another route is in progress',async()=>{
 const world=ready(),cast=ids(world);
 startExpedition(world,'brook',cast,expeditionToken(world));
 chooseExpedition(world,'listen',expeditionToken(world));
 completeExpedition(world,expeditionToken(world));
 startExpedition(world,'grove',cast,expeditionToken(world));
 const before=structuredClone(world),win=new Window();
 const root=win.document.createElement('div');win.document.body.append(root);
 const panel=mountEncounterPanel(root,{getWorld:()=>world,initialMode:'garden',transact:async fn=>{fn(world);validateWorld(world);}});
 try{
  root.querySelector('[data-expedition-revisit="expedition-brook"]').click();
  await settle();
  const result=root.querySelector('[data-expedition-revisit-result="expedition-brook"]');
  assert.equal(result.querySelector('[data-expedition-observation]').dataset.expeditionObservation,'look');
  assert.equal(world.expedition.entries[0].revisitApproach,'look');
  const observed=structuredClone(world);
  delete observed.expedition.entries[0].revisitApproach;
  observed.revision=before.revision;
  assert.deepEqual(observed,before);
  root.querySelector('[data-expedition-next]').click();
  assert.ok(root.querySelector('[data-expedition-choice="listen"]'));
 }finally{panel.destroy();win.happyDOM.abort();}
});

test('discovery play only projects recorded observations in their original garden',()=>{
 const w=ready(),html=()=>renderExpedition(w);
 startExpedition(w,'brook',ids(w),expeditionToken(w));
 chooseExpedition(w,'listen',expeditionToken(w));
 assert.doesNotMatch(html(),/data-expedition-play-area/);
 completeExpedition(w,expeditionToken(w));
 const before=structuredClone(w);
 assert.match(html(),/data-expedition-play="listen"/);
 assert.doesNotMatch(html(),/data-expedition-play="look"/);
 assert.equal((html().match(/data-expedition-play-bird=/g)||[]).length,2);
 assert.deepEqual(w,before);
 encounterSystem.selectGarden(w,'mizukagami',expeditionToken(w));
 assert.doesNotMatch(html(),/data-expedition-play-area/);
 encounterSystem.selectGarden(w,'komorebi',expeditionToken(w));
 w.paused=true;
 assert.doesNotMatch(html(),/data-expedition-play-area/);
});
