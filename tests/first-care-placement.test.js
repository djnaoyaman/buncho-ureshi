import {test} from 'node:test';
import assert from 'node:assert/strict';
import {firstCarePlacement} from '../src/first-care-guide.js';
const box=(left,top,width,height)=>({left,top,right:left+width,bottom:top+height,width,height});
test('optional card stays at its preferred point when safe',()=>{
 const frame=box(0,0,320,568),card=box(12,64,260,129);
 assert.deepEqual(firstCarePlacement(frame,card,[]),{left:12,top:64});
});
test('safe card position clears navigation and toolbar while keeping 6px between them',()=>{
 const frame=box(0,0,320,568),card=box(12,64,260,129);
 const nav=box(12,78,296,44),toolbar=box(12,136,296,64);
 assert.deepEqual(firstCarePlacement(frame,card,[nav,toolbar]),{left:12,top:206});
});
test('landscape can choose a clear side rather than covering a native button',()=>{
 const frame=box(0,0,667,375),card=box(12,43,260,119),nav=box(8,58,304,44),bird=box(290,230,90,100);
 const actual=firstCarePlacement(frame,card,[nav,bird]);
 assert.ok(actual);
 for(const obstacle of [nav,bird])assert.ok(actual.left+card.width+6<=obstacle.left||actual.left>=obstacle.right+6||actual.top+card.height+6<=obstacle.top||actual.top>=obstacle.bottom+6);
});
test('no full card fits in a crowded frame; 44px resume control has a measured gap',()=>{
 const frame=box(0,0,568,320),card=box(12,43,260,129),compact=box(12,43,116,44);
 const obstacles=[box(8,8,552,102),box(8,166,552,146)];
 assert.equal(firstCarePlacement(frame,card,obstacles),null);
 assert.deepEqual(firstCarePlacement(frame,compact,obstacles),{left:12,top:116});
});
test('every returned candidate stays in frame and outside the actual obstacles',()=>{
 let seed=23;const r=n=>(seed=(seed*1664525+1013904223)>>>0)%n;
 for(let i=0;i<200;i++){
  const frame=box(7,15,320+r(350),240+r(600)),card=box(r(450),r(650),100+r(170),44+r(100));
  const blocks=Array.from({length:5},()=>box(r(620),r(740),44+r(150),44+r(140)));
  const plan=firstCarePlacement(frame,card,blocks);
  if(!plan)continue;
  assert.ok(plan.left>=frame.left+8&&plan.top>=frame.top+8&&plan.left+card.width<=frame.right-8&&plan.top+card.height<=frame.bottom-8);
  for(const b of blocks)assert.ok(plan.left+card.width+6<=b.left||plan.left>=b.right+6||plan.top+card.height+6<=b.top||plan.top>=b.bottom+6);
 }
});
