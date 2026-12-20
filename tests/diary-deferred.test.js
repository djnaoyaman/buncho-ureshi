import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {createWorld,advanceTicks,validateWorld,eventText,renameBird} from '../src/engine.js';
import {renderDiaryPaper,populateFullDiary} from '../src/diary-paper.js';
import {allBirds} from '../src/world-birds.js';

test('a fresh notebook builds only milestones and up to three shared choices; native full disclosure restores every original record and card',()=>{
 const world=createWorld(Date.UTC(2026,10,2,12));world.settings.adoptionMode='auto';
 advanceTicks(world,2000);validateWorld(world);
 renameBird(world,'b1','<おもち>&');validateWorld(world);
 const original=JSON.stringify(world);
 const records=[...new Map([...world.journal,...world.events].map(e=>[e.id,e])).values()].sort((a,b)=>b.tick-a.tick||Number(b.id.slice(1))-Number(a.id.slice(1)));
 assert.ok(records.length>100);
 const portrait=b=>`<span data-portrait="${b.id}"></span>`;
 const window=new Window();const {document}=window;
 document.body.innerHTML=renderDiaryPaper(world,{portrait,deferFull:true});
 const full=document.querySelector('.game-full-diary');
 assert.equal(full.querySelector('summary').textContent,'すべての日記 · '+records.length+'件');
 const roster=new Set(allBirds(world).filter(b=>['egg','chick','juvenile','adult'].includes(b.stage)).map(b=>b.id));
 const shared=records.filter(e=>['play','bath'].includes(e.kind)&&e.ids.length===2&&new Set(e.ids).size===2&&e.ids.every(id=>roster.has(id)));
 const milestone=document.querySelector('.diary-paper-milestone-heading');
 const recent=document.querySelector('.diary-paper-play');
 assert.equal(milestone.nextElementSibling.className,'game-diary diary-paper-pages');
 if(shared.length){
  assert.equal(full.nextElementSibling.textContent,'いっしょに遊んだ思い出');
  assert.equal(recent.nextElementSibling,milestone);
  assert.deepEqual([...recent.querySelectorAll('button[data-game-event-art]')].map(b=>b.dataset.gameEventArt),shared.slice(0,3).map(e=>e.id));
 }else{
  assert.equal(recent,null);
  assert.equal(full.nextElementSibling,milestone);
 }
 assert.equal(full.querySelectorAll('li').length,0);
 assert.ok(document.querySelectorAll('.diary-paper-pages .diary-paper-entry').length<=12);
 assert.equal(populateFullDiary(full,world),false,'closed disclosure stays deferred');
 full.open=true;
 assert.equal(populateFullDiary(full,world),true);
 const rows=[...full.querySelectorAll('.diary-paper-all > li')];
 assert.equal(rows.length,records.length);
 assert.deepEqual(rows.map(el=>el.querySelector('details').dataset.gameDetails.slice('diary-all-'.length)),records.map(e=>e.id));
 assert.deepEqual(rows.map(el=>el.querySelector('.diary-paper-event').textContent),records.map(e=>eventText({birds:allBirds(world)},e)));
 assert.deepEqual(rows.map(el=>el.querySelector('.diary-paper-date').textContent),records.map(e=>new Date(e.at).toLocaleString('ja-JP')+(e.id.startsWith('legacy-pair-')||Number(e.id.slice(1))<=(world.clock?.legacyEventMax??-1)?'（旧時計の記録）':'')));
 assert.deepEqual(rows.flatMap(el=>[...el.querySelectorAll('button[data-game-event-art]')].map(b=>b.dataset.gameEventArt)),records.filter(e=>['egg','hatch','grow','pair'].includes(e.kind)||shared.includes(e)).map(e=>e.id));
 assert.equal(full.querySelector('[data-diary-deferred]'),null);
 const fullBefore=full.querySelector('.diary-paper-all').innerHTML;
 assert.equal(populateFullDiary(full,world),false,'opening the same disclosure does not rebuild its focus targets');
 const reference=document.createElement('div');
 reference.innerHTML=renderDiaryPaper(world,{portrait});
 assert.equal(fullBefore,reference.querySelector('.diary-paper-all').innerHTML);
 assert.equal(JSON.stringify(world),original);
 window.close();
});

test('deferred records keep missing subjects, old-clock labels and escaped text without changing the source',()=>{
 const world=createWorld(Date.UTC(2026,10,2,12));
 renameBird(world,'b1','<おもち>&');
 const e={id:'legacy-pair-fixture',kind:'grow',tick:1,at:0,ids:['missing'],data:{stage:'adult'},condition:'<b>',result:'<&>'};
 // A display-only legacy fixture; never written to a game save.
 world.journal.push(e);
 const snapshot=JSON.stringify(world);
 const window=new Window();const {document}=window;
 document.body.innerHTML=renderDiaryPaper(world,{deferFull:true});
 const full=document.querySelector('.game-full-diary');full.open=true;populateFullDiary(full,world);
 const row=full.querySelector('[data-game-details="diary-all-legacy-pair-fixture"]').closest('li');
 assert.equal(row.querySelector('.diary-paper-event').textContent,eventText({birds:allBirds(world)},e));
 assert.match(row.querySelector('.diary-paper-date').textContent,/旧時計の記録/);
 assert.equal(row.querySelector('details b'),null);
 assert.match(row.querySelector('details').textContent,/<b>/);
 assert.equal(JSON.stringify(world),snapshot);
 window.close();
});
