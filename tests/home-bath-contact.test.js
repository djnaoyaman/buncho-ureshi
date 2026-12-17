import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fieldPositions} from '../src/field-visuals.js';
import {createWorld, advanceTicks, fieldBirds} from '../src/engine.js';
const NOW=Date.UTC(2026,11,17,1);
const seeds=[1,2,3,4,5,6,7,8,4401,842911,333,1922,11,14,2026];

test('natural baths in the early home share the existing floor and preserve the world',()=>{
 let cases=0, pairs=0, five=0;
 for(const seed of seeds){
  const world=createWorld(NOW,seed);
  for(let tick=0;tick<=120;tick++){
   if(tick)advanceTicks(world,1);
   const before=JSON.stringify(world), birds=fieldBirds(world);
   const mature=birds.filter(b=>!['egg','chick'].includes(b.stage));
   const bath=mature.filter(b=>b.action.kind==='bath');
   if(mature.length>5||mature.length!==birds.length||!bath.length)continue;
   for(const variant of ['wide','tall']){
    const positions=fieldPositions(birds,variant,'home');
    assert.equal(positions.size,birds.length);
    assert.equal(new Set([...positions.values()].map(p=>p.id)).size,positions.size);
    const onTray=bath.map(b=>positions.get(b.id));
    assert.ok(onTray.every(p=>p.y===.79&&p.interactive&&p.zone==='bath'));
    assert.ok(onTray.some(p=>p.x>=.8));
    if(bath.length===5)five++;
    for(const b of bath){
     const p=positions.get(b.id);
     assert.ok(p.x-p.width*.54>=0&&p.x+p.width*.46<=1);
     const other=bath.find(o=>o!==b&&o.id===b.action.target&&o.action.target===b.id&&o.action.startedTick===b.action.startedTick);
     if(other){assert.ok(Math.abs(p.x-positions.get(other.id).x)<=.22);pairs++;}
    }
    const sorted=onTray.sort((a,b)=>a.x-b.x);
    for(let i=1;i<sorted.length;i++)assert.ok(sorted[i].x-sorted[i-1].x>(sorted[i].width+sorted[i-1].width)/2-.001);
    cases++;
   }
   assert.equal(JSON.stringify(world),before);
  }
 }
 assert.ok(cases>1000&&pairs>100&&five>0,`cases ${cases}, pairs ${pairs}, five ${five}`);
});

test('ordinary early room contacts, young, visiting species, and other places remain unchanged',()=>{
 const bird=(id,kind='rest',stage='adult',entry)=>({id,stage,action:{kind,target:null,startedTick:4},...(entry?{entry}:{})});
 for(const variant of ['wide','tall']){
  const tall=variant==='tall', upper=tall?.371:.379;
  const solo=fieldPositions([bird('b')],variant).get('b');
  assert.equal(solo.x,.4);assert.equal(solo.y,.79);assert.equal(solo.id,'field-contact-0');
  for(const place of ['home','park','friend']){
   const rest=[bird('a'),bird('b'),bird('c')];
   const batch=rest.map(b=>({...b,action:{...b.action,kind:'bath'}}));
   if(place!=='home'){
    const baseline=fieldPositions(rest,variant,place), changed=fieldPositions(batch,variant,place);
    for(const b of rest)assert.deepEqual(changed.get(b.id),{...baseline.get(b.id),zone:'bath'});
   }
   if(place==='home'){
    const expected=fieldPositions(rest,variant,place);
    assert.deepEqual([...expected.values()].map(p=>[p.x,p.y]),[[.2,upper],[.4,upper],[.6,upper]]);
    for(const roster of [[...rest,bird('egg','rest','egg')],[...rest,bird('guest','rest','adult',true)],Array.from({length:6},(_,i)=>bird('x'+i))]){
     const baseline=fieldPositions(roster,variant,place);
     const changed=fieldPositions(roster.map((b,i)=>i?b:{...b,action:{...b.action,kind:'bath'}}),variant,place);
     for(const b of roster)assert.deepEqual(changed.get(b.id),{...baseline.get(b.id),...(b===roster[0]?{zone:'bath'}:{})});
    }
   }
  }
 }
});
