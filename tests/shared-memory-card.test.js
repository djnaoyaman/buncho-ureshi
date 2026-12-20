import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,createBird,validateWorld,economyToken,inviteHomeCompanion} from '../src/engine.js';
import {gameCardSeed,renderDiaryPaper} from '../src/diary-paper.js';
import {makeStudioTemplate,validateStudioState} from '../src/studio.js';
function family(){
 const w=createWorld(Date.UTC(2026,11,20),42);w.paused=true;
 const a=w.birds[0],b=createBird(w,{name:'ゆき',home:'resident',color:'silver'}),c=createBird(w,{name:'ゆき',home:'resident',color:'cinnamon',stage:'juvenile'});
 for(const x of [a,b,c]){x.personality={curiosity:70,sociability:60,caution:20};x.needs.energy=80;}
 a.preference=b.preference='水浴び';c.preference='静かな枝';
 validateWorld(w);return w;
}
test('actual chosen activity makes a distinct editable artwork of exactly those two IDs, including same-name juveniles',()=>{
 const cards=[];
 for(const [i,kind,bg] of [[1,'bath',4],[2,'play',5]]){
  const w=family(),a=w.birds[0],peer=w.birds[i];
  assert.equal(inviteHomeCompanion(w,a.id,peer.id,economyToken(w)).topic,kind);
  const e=w.events.at(-1),before=structuredClone(w),seed=gameCardSeed(w,a,e);
  assert.deepEqual(seed.birds,[a,peer].map(({id,name,color,stage})=>({id,name,color,stage})));
  assert.equal(seed.event,kind);assert.equal(seed.date,'1日目 0時');
  const art=makeStudioTemplate(2,seed);assert.ok(validateStudioState(art));assert.equal(art.background,bg);
  assert.deepEqual(art.items.filter(x=>x.kind==='bird').map(x=>[x.birdName,x.birdColor,x.birdStage]),[a,peer].map(x=>[x.name,x.color,x.stage]));
  assert.ok(art.items.some(x=>x.kind==='text'&&x.text.includes(seed.date)));
  art.title='わたしの作品';art.items.find(x=>x.kind==='bird').x=.3;assert.ok(validateStudioState(art));
  assert.equal(JSON.stringify(w),JSON.stringify(before));assert.deepEqual(validateWorld(JSON.parse(JSON.stringify(w))),w);
  cards.push(art);
 }
 assert.notEqual(cards[0].palette,cards[1].palette);
});
test('recent choices are bounded; every retained valid pair still has its own card in the full diary; missing or duplicated IDs never offer a card',()=>{
 const w=family(),[a,b,c]=w.birds;
 inviteHomeCompanion(w,a.id,b.id,economyToken(w));
 const e=w.events.at(-1);w.events=[...Array.from({length:5},(_,i)=>({...e,id:'e'+(i+10),ids:[a.id,i%2?c.id:b.id],kind:i%2?'play':'bath'})),{...e,id:'e20',ids:[a.id,'gone']},{...e,id:'e21',ids:[b.id,b.id]}];
 const before=JSON.stringify(w);
 const targets=html=>[...html.matchAll(/data-game-event-art="([^"]+)"/g)].map(m=>m[1]);
 const global=renderDiaryPaper(w,{deferFull:true});assert.deepEqual(targets(global),['e14','e13','e12']);
 const focused=renderDiaryPaper(w,{deferFull:true,birdId:c.id});assert.deepEqual(targets(focused),['e13','e11']);
 const full=renderDiaryPaper(w);assert.deepEqual(targets(full.slice(0,full.indexOf('</details><h4>いっしょに遊んだ思い出'))),['e14','e13','e12','e11','e10']);
 assert.equal(JSON.stringify(w),before);
});
