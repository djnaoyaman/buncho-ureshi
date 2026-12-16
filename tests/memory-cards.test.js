import test from 'node:test';
import assert from 'node:assert/strict';
import {gameCardSeed} from '../src/diary-paper.js';
import {makeStudioTemplate,validateStudioState} from '../src/studio.js';

function member(id,name,extra={}){
  return {id,name,home:'resident',color:'white',stage:'adult',parents:[],partner:null,...extra};
}
function household(){
  const a=member('b1','エド',{partner:'b2'});
  const b=member('b2','せり',{partner:'b1',color:'sakura'});
  const children=['はな','まめ','ふう','こめ'].map((name,i)=>member('b'+(i+3),name,{parents:['b1','b2'],color:'cinnamon'}));
  return {birds:[a,b,...children,member('b7','お客さん',{home:'visitor'})],tick:91};
}
const figures=state=>state.items.filter(o=>o.kind==='bird');
const words=state=>state.items.filter(o=>o.kind==='text').map(o=>o.text);

test('family card shows all six residents once, from a parent or a child, without changing their save',()=>{
  const world=household(),before=JSON.stringify(world);
  for(const subject of world.birds.slice(0,6)){
    const seed=gameCardSeed(world,subject);
    const state=makeStudioTemplate(2,seed);
    assert.ok(validateStudioState(state));
    assert.equal(state.title,subject.name+'の家族');
    assert.equal(figures(state).length,6);
    assert.equal(new Set(figures(state).map(o=>o.y)).size,2);
    assert.equal(new Set(figures(state).map(o=>[o.x,o.y].join(','))).size,6);
    for(const b of world.birds.slice(0,6)){
      assert.equal(figures(state).filter(o=>o.birdName===b.name).length,1);
      assert.ok(words(state).includes(b.name));
    }
    assert.ok(!words(state).includes('お客さん'));
    assert.ok(!words(state).join('').includes('family'));
  }
  assert.equal(JSON.stringify(world),before);
});

test('unrelated housemates with identical names stay off a selected bird’s profile card',()=>{
  const world=household();
  const guest=member('b8','はな',{color:'silver'});
  world.birds[5]=guest;
  const seed=gameCardSeed(world,guest);
  assert.deepEqual(seed.birds,[{id:'b8',name:'はな',color:'silver',stage:'adult'}]);
  assert.deepEqual(seed.names,['はな']);
  const related=gameCardSeed(world,world.birds[2]);
  assert.deepEqual(related.birds.map(b=>b.id),['b3','b1','b2','b4','b5']);
});

test('egg, hatch and growth cards use journal stages, not the current adult or a future partner',()=>{
  const world=household(),subject=world.birds[2];
  subject.partner='b8';
  world.archive=[member('b8','つき',{home:'departed'})];
  const before=JSON.stringify(world);
  for(const [kind,stage] of [['egg','egg'],['hatch','chick'],['grow','juvenile'],['grow','adult']]){
    const e={kind,ids:['b3','b1','b2'],tick:25,data:kind==='egg'?{}:{stage}};
    const seed=gameCardSeed(world,subject,e);
    assert.deepEqual(seed.birds.map(b=>b.id),e.ids);
    const state=makeStudioTemplate(2,seed);
    assert.ok(validateStudioState(state));
    const child=figures(state).find(o=>o.birdName==='はな');
    assert.equal(child.birdStage,stage);
    assert.equal(child.birdColor,'cinnamon');
    assert.equal(child.x,.5);
    assert.ok(!words(state).join('').includes(kind));
    assert.ok(words(state).join('').includes('ゲームの2日目 1時'));
  }
  assert.equal(JSON.stringify(world),before);
});

test('legacy pair card uses recorded partners even after one leaves, without substituting missing birds',()=>{
  const world=household(),a=world.birds[0];
  world.archive=[member('b8','ゆき',{home:'departed'})];
  const e={id:'legacy-pair-b1',kind:'pair',ids:['b1','b8'],tick:5};
  const seed=gameCardSeed(world,a,e);
  assert.deepEqual(seed.names,['エド','ゆき']);
  const state=makeStudioTemplate(2,seed);
  assert.ok(validateStudioState(state));
  assert.ok(words(state).join('').includes('つがいになった日'));
  const missing=gameCardSeed(world,undefined,{kind:'hatch',ids:['gone'],tick:1});
  assert.equal(figures(makeStudioTemplate(2,missing)).length,0);
});

test('a full household still keeps both parents and a partner living elsewhere',()=>{
  const world=household(),subject=world.birds[0];
  subject.parents=['b8','b9'];subject.partner='b10';
  world.archive=['りん','れん','むぎ'].map((name,i)=>member('b'+(8+i),name,{home:'departed'}));
  const state=makeStudioTemplate(2,gameCardSeed(world,subject));
  assert.ok(validateStudioState(state));
  assert.equal(figures(state).length,9);
  assert.equal(new Set(figures(state).map(o=>o.y)).size,3);
  assert.equal(new Set(figures(state).map(o=>o.birdName)).size,9);
});
