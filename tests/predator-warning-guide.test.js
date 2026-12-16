import test from 'node:test';
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {createWorld} from '../src/engine.js';
import {arriveGardenRaptor,raptorToken} from '../src/garden-raptors.js';
import {renderRaptorNotice,updateRaptorNotice} from '../src/garden-raptor-ui.js';
import {renderCrowNotice} from '../src/garden-crow-ui.js';
import {renderGardenAboutBooklet} from '../src/garden-about-booklet.js';
const now=Date.UTC(2026,10,11);
test('urgent threshold uses remaining observed time, preserves focused exit and never writes the world',()=>{
 const w=createWorld(now);w.encounters.garden.open=true;w.field.place='park';w.encounters.gardenFriends.attendees=['b1'];
 arriveGardenRaptor(w,'black-kite',now,{...raptorToken(w),gardenId:w.encounters.garden.id});
 const win=new Window();try{
  w.encounters.raptor.active.remainingMs=10001;win.document.body.innerHTML=renderRaptorNotice(w);
  const home=win.document.querySelector('button');
  assert.equal(home.textContent,'おうちへ戻る');
  assert.equal(win.document.querySelector('[data-raptor-seconds]').textContent,'11');
  assert.match(win.document.querySelector('.game-raptor-deadline').textContent,/自動で帰るまで\s*11\s*秒/);
  home.focus();assert.equal(win.document.querySelector('[data-raptor-notice]').dataset.raptorUrgent,'false');
  w.encounters.raptor.active.remainingMs=10000;const before=structuredClone(w);updateRaptorNotice(win.document.body,w);
  assert.equal(win.document.querySelector('[data-raptor-notice]').dataset.raptorUrgent,'true');assert.equal(home.textContent,'今すぐ帰る');assert.equal(win.document.activeElement,home);assert.equal(win.document.querySelector('[data-raptor-seconds]').textContent,'10');assert.deepEqual(w,before);
  updateRaptorNotice(win.document.body,w);assert.equal(win.document.activeElement,home);
 }finally{win.happyDOM.abort();}
});
test('shadow and garden guide distinguish arrival odds, escape time and consequences without mutation',()=>{
 const w=createWorld(now),before=structuredClone(w),notice=renderCrowNotice(w,{warning:'large-billed-crow',now});
 assert.match(notice,/6秒でカラスが来る/);assert.match(notice,/来る前に/);assert.doesNotMatch(notice,/事故死/);
 const guide=renderGardenAboutBooklet({name:'庭',description:'創作の庭'});
 assert.match(guide,/事故が起きるわりあいではない/);
 assert.match(guide,/にわで3秒すごす/);
 assert.match(guide,/そのあとも、鳥が来られるときは最短で1分ごと/);
 assert.match(guide,/来るチャンスは、毎回35%/);
 assert.match(guide,/カラス5：もうきん5/);
 assert.match(guide,/あぶないもうきんが来るのは、全部の鳥を合わせて24時間に1回まで/);
 assert.match(guide,/次のカラスまで10分/);
 assert.match(guide,/もうきんが来たあとは、2分たつと/);
 assert.doesNotMatch(guide,/1分ごとに1%|毎回1%|25%|事故死|命をなくします/);
 assert.match(guide,/帰るかどうかをえらんでいる間は、時間が止まる/);
 assert.match(guide,/「残る」をえらぶと、のこり時間が動きだす/);
 assert.match(guide,/1分以内に帰ろう/);
 assert.match(guide,/のこり10秒になると、ボタンが「今すぐ帰る」/);
 assert.match(guide,/のこり時間がゼロになったら、みんなで自動で帰る/);
 assert.match(guide,/おうちでるす番している文鳥は、ねらわれない/);
 assert.deepEqual(w,before);
});
