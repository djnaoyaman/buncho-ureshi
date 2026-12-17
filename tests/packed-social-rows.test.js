import {test} from 'node:test';
import assert from 'node:assert/strict';
import {packedSocialRows} from '../src/field-visuals.js';
const bird=id=>({id,stage:'adult',action:{kind:'rest',target:null,startedTick:4}});
const pair=(a,b,kind='play')=>{a.action={kind,target:b.id,startedTick:4};b.action={kind,target:a.id,startedTick:4};};
const adjacent=(rows,a,b)=>rows.some(row=>row.some((x,i)=>x.id===a&&(row[i-1]?.id===b||row[i+1]?.id===b)));
test('already adjacent or solitary birds keep every existing contact',()=>{
  const a=bird('a'),b=bird('b'),c=bird('c'),d=bird('d'),e=bird('e'),f=bird('f'),rows=[[a,b,c],[d,e,f]];
  assert.equal(packedSocialRows(rows,new Set()),rows);
  pair(b,c);
  assert.deepEqual(packedSocialRows(rows,new Set()),rows);
  d.action={kind:'play',target:e.id,startedTick:4};
  e.action={kind:'play',target:d.id,startedTick:3};
  assert.deepEqual(packedSocialRows(rows,new Set()),rows);
});
test('packed rail keeps opposite-row partners together without mutating any bird or guest contact',()=>{
  const cells=Array.from({length:11},(_,i)=>bird('b'+i)),rows=[cells.slice(0,4),cells.slice(4,8),cells.slice(8)];
  const guests=new Set(cells.slice(0,5).map(b=>b.id));pair(cells[5],cells[10]);pair(cells[6],cells[9],'bath');
  const before=structuredClone(rows),out=packedSocialRows(rows,guests);
  assert.deepEqual(rows,before);
  assert.deepEqual(out.map(r=>r.length),[4,4,3]);
  assert.ok(adjacent(out,'b5','b10'));assert.ok(adjacent(out,'b6','b9'));
  assert.deepEqual(out.flat().slice(0,5),cells.slice(0,5));
  assert.deepEqual(out.flat().map(b=>b.id).sort(),cells.map(b=>b.id).sort());
  assert.deepEqual(packedSocialRows(rows,guests),out);
});
test('all available adjacent contacts are used across odd and even crowded rows',()=>{
  for(const sizes of [[4,4,3],[4,4,4],[5,4,6],[4,6,6],[4,5,5],[4,3,3]])for(let guests=0;guests<=6;guests++){
    const slots=Array.from({length:sizes.reduce((a,b)=>a+b)},(_,i)=>bird('b'+i));
    let k=0;const rows=sizes.map(size=>{const r=slots.slice(k,k+size);k+=size;return r;});
    const pairs=[];for(let a=guests,b=slots.length-1;a<b;a++,b--){pair(slots[a],slots[b],a%2?'play':'bath');pairs.push([slots[a].id,slots[b].id]);}
    const foreign=new Set(slots.slice(0,guests).map(b=>b.id)),before=structuredClone(rows);
    const capacity=rows.reduce((n,row)=>n+Math.floor(row.filter(b=>!foreign.has(b.id)).length/2),0);
    const out=packedSocialRows(rows,foreign);
    assert.deepEqual(rows,before);
    assert.deepEqual(out.map(r=>r.length),sizes);
    assert.deepEqual(out.flat().slice(0,guests),slots.slice(0,guests));
    assert.deepEqual(out.flat().map(b=>b.id).sort(),slots.map(b=>b.id).sort());
    assert.equal(pairs.filter(([a,b])=>adjacent(out,a,b)).length,Math.min(capacity,pairs.length),sizes+'/'+guests);
    const close=packedSocialRows(rows,foreign,{minAdjacentRowSize:3});
    const closerCapacity=rows.filter(row=>row.length>=3).reduce((n,row)=>n+Math.floor(row.filter(b=>!foreign.has(b.id)).length/2),0);
    assert.equal(pairs.filter(([a,b])=>adjacent(close,a,b)).length,Math.min(capacity,pairs.length),sizes+'/'+guests);
    assert.equal(pairs.filter(([a,b])=>adjacent(close.filter(row=>row.length>=3),a,b)).length,Math.min(closerCapacity,pairs.length),sizes+'/'+guests);
    assert.deepEqual(close.flat().slice(0,guests),slots.slice(0,guests));
    assert.deepEqual(close.flat().map(b=>b.id).sort(),slots.map(b=>b.id).sort());

  }
});
test('avoid a distant two-cell rail if closer adjacent contacts are free',()=>{
  const slots=Array.from({length:10},(_,i)=>bird('b'+i)),rows=[slots.slice(0,4),slots.slice(4,8),slots.slice(8)];
  pair(slots[8],slots[9]);
  assert.deepEqual(packedSocialRows(rows,new Set()),rows);
  const out=packedSocialRows(rows,new Set(),{minAdjacentRowSize:3});
  assert.ok(adjacent(out.slice(0,2),'b8','b9'));assert.deepEqual(out.map(r=>r.length),[4,4,2]);
});
