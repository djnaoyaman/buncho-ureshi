import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseHomeMovement,homeAutonomySweep} from '../src/home-autonomy-plan.js';

const bird={left:90,right:130,top:120,bottom:160},clip={left:8,right:310,top:30,bottom:245};
test('a hop uses a nearby seat and leaves room along the entire arc',()=>{
 const seats=[{dx:15,dy:0},{dx:-15,dy:0}];
 assert.equal(chooseHomeMovement({bird,clip,seats}).kind,'hop');
 assert.equal(chooseHomeMovement({bird,clip,seats,preferLeft:true}).dx,-15);
 assert.equal(chooseHomeMovement({bird,clip,seats,neighbors:[{left:134,right:159,top:119,bottom:140}]}).dx,-15);
 assert.deepEqual(homeAutonomySweep(bird,15,0,12),{left:90,right:145,top:108,bottom:160});
});
test('a different level requires wing frames and clearance',()=>{
 const seats=[{dx:36,dy:-42}];
 assert.equal(chooseHomeMovement({bird,clip,seats}),null);
 assert.equal(chooseHomeMovement({bird,clip,seats,allowFlight:true}).kind,'flight');
 assert.equal(chooseHomeMovement({bird,clip,seats,allowFlight:true,neighbors:[{left:142,right:152,top:65,bottom:77}]}),null);
});
test('no seat, no bounds, out-of-view seats and nonfinite geometry fail closed',()=>{
 for(const opts of [{},{clip:null},{seats:[{dx:-90,dy:0}]},{seats:[{dx:Infinity,dy:0}]}]){
  assert.equal(chooseHomeMovement({bird,clip,allowFlight:true,...opts}),null);
 }
});

test('short wing-assisted flights still require full clearance',()=>{
 const seats=[{dx:16,dy:0}];
 assert.equal(chooseHomeMovement({bird,clip,seats,allowFlight:true,wantFlight:true}).kind,'flight');
 assert.equal(chooseHomeMovement({bird,clip,seats,allowFlight:false,wantFlight:true}),null);
});

test('motion starts grounded, brakes, extends feet, and lands at the reserved point',async()=>{
 const {homeFrame}=await import('../src/home-autonomy.js');
 for(const kind of ['hop','flight']){
  let progress=0;
  for(let step=0;step<=100;step++){
   const frame=homeFrame(kind,step/100,12);
   assert.ok(frame.progress>=progress&&frame.progress<=1);
   assert.ok(frame.height>=0);
   progress=frame.progress;
  }
  assert.equal(homeFrame(kind,.7,12).phase,'brake');
  assert.equal(homeFrame(kind,.8,12).phase,'feet');
  assert.deepEqual(homeFrame(kind,1,12),{progress:1,height:0,phase:'ground',pose:null});
 }
 assert.equal(homeFrame('peck',.4,0).pose,'peck');
});
