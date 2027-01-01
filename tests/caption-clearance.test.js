import test from 'node:test';
import assert from 'node:assert/strict';
import {captionClearance} from '../src/caption-clearance.js';
const r=(left,top,right,bottom)=>({left,top,right,bottom});
const frame=r(0,0,390,844),garden=r(286,789,386,839),hand=r(5,789,48,840);
// Approximated bounds read visually from screenshots; not claimed as DOM measurements.
test('390px initial caption intrudes into garden rail; candidate clears the whole tail',()=>{
  const caption=r(87,789,303,827);
  const y=captionClearance({frame,caption,obstacles:[garden,hand]});
  assert.equal(y,738);
  assert(y+38+9+4<=garden.top);
});
test('after text expands, placement must use the new width',()=>{
 const short=r(139,790,251,820),long=r(87,790,303,820);
 assert.equal(captionClearance({frame,caption:short,obstacles:[garden,hand]}),790);
 assert.equal(captionClearance({frame,caption:long,obstacles:[garden,hand]}),746);
});
test('safe preferred position is retained',()=>{
 const caption=r(87,740,303,770);
 assert.equal(captionClearance({frame,caption,obstacles:[garden,hand]}),740);
});
test('unplaceable, malformed or horizontally outside captions return null',()=>{
 const caption=r(10,30,380,300);
 assert.equal(captionClearance({frame,caption,obstacles:[r(0,0,390,844)]}),null);
 assert.equal(captionClearance({frame,caption:r(-1,4,80,34),obstacles:[]}),null);
 assert.equal(captionClearance({frame,caption:r(10,30,90,45),obstacles:[],tail:-1}),null);
 assert.equal(captionClearance({frame:null,caption,obstacles:[]}),null);
});
for(const width of [320,390,414])for(const height of [568,844])for(const bubbleWidth of [60,100,180,220,260])for(const bubbleHeight of [24,48,72])for(const top of [20,160,height-70]){
 test(`geometry ${width}x${height} bubble ${bubbleWidth}x${bubbleHeight} top ${top}`,()=>{
   const f=r(0,0,width,height),x=(width-bubbleWidth)/2,caption=r(x,top,x+bubbleWidth,top+bubbleHeight);
   const obstacles=[r(4,4,width-4,64),r(4,height-54,48,height-4),r(width-104,height-54,width-4,height-4),r(width/2-30,height*.56,width/2+30,height*.56+70)];
   const y=captionClearance({frame:f,caption,obstacles});
   if(y===null){
      // exhaustive integer check: no legal y can exist if candidate returns null
      let legal=0;for(let t=8;t<=height-8-bubbleHeight-9;t++){if(obstacles.every(o=>o.right+4<=x||o.left-4>=x+bubbleWidth||t+bubbleHeight+9+4<=o.top||t>=o.bottom+4))legal++}
      assert.equal(legal,0);return;
   }
   assert(y>=8&&y+bubbleHeight+9<=height-8);
   for(const o of obstacles)assert(o.right+4<=x||o.left-4>=x+bubbleWidth||y+bubbleHeight+9+4<=o.top||y>=o.bottom+4);
 });
}
