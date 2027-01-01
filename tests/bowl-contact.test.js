import {poseGeometry} from '../src/bird-poses.js';
import {targets} from '../src/lovely-targets.js';
import {drinkAnchor} from '../src/drink-anchor.js';
import assert from 'node:assert/strict';
const vector={mint:[82,133],rose:[85,102],sky:[85,94],lemon:[83,140],lavender:[85,93],peach:[85,111],cream:[86,91],aqua:[95,62]};
const grains={
 "feed-mint-lovely": {
  "file": "feed-mint-lovely-v10.webp",
  "cup": [
   100,
   91.87,
   38.74,
   13.38
  ],
  "legacy": [
   100,
   94,
   50,
   8.85
  ]
 },
 "feed-rose-lovely": {
  "file": "feed-rose-lovely-v10.webp",
  "cup": [
   100,
   91.7,
   39.55,
   11.15
  ],
  "legacy": [
   100,
   92,
   47,
   7.84
  ]
 },
 "feed-sky-lovely": {
  "file": "feed-sky-lovely-v10.webp",
  "cup": [
   100,
   103.52,
   48.41,
   10.02
  ],
  "legacy": [
   100,
   106,
   60,
   10.96
  ]
 },
 "feed-lemon-lovely": {
  "file": "feed-lemon-lovely-v10.webp",
  "cup": [
   100,
   90.29,
   30.63,
   14.93
  ],
  "legacy": [
   100,
   91,
   47,
   7.84
  ]
 },
 "feed-lavender-lovely": {
  "file": "feed-lavender-lovely-v10.webp",
  "cup": [
   100.01,
   119.1,
   39.82,
   11.11
  ],
  "legacy": [
   100,
   128,
   60,
   10.96
  ]
 },
 "feed-peach-lovely": {
  "file": "feed-peach-lovely-v10.webp",
  "cup": [
   100,
   78.69,
   39.54,
   13.89
  ],
  "legacy": [
   100,
   79,
   45,
   7.4
  ]
 },
 "feed-cream-lovely": {
  "file": "feed-cream-lovely-v10.webp",
  "cup": [
   52.37,
   89.93,
   26.45,
   10.09
  ],
  "legacy": [
   100,
   94,
   51,
   9.14
  ]
 },
 "feed-aqua-lovely": {
  "file": "feed-aqua-lovely-v10.webp",
  "cup": [
   100,
   73.01,
   33.24,
   15.36
  ],
  "legacy": [
   100,
   67,
   28,
   3.28
  ]
 },
 "feed-mint-special": {
  "file": "feed-mint-special-v14.webp",
  "cup": [
   99.7981,
   93.6423,
   41.5908,
   12.9214
  ],
  "legacy": [
   100,
   94,
   50,
   8.85
  ]
 },
 "feed-rose-special": {
  "file": "feed-rose-special-v14.webp",
  "cup": [
   100.4277,
   88.4157,
   44.9096,
   11.1205
  ],
  "legacy": [
   100,
   92,
   47,
   7.84
  ]
 },
 "feed-sky-special": {
  "file": "feed-sky-special-v14.webp",
  "cup": [
   99.1921,
   117.8571,
   50.0887,
   6.0591
  ],
  "legacy": [
   100,
   106,
   60,
   10.96
  ]
 },
 "feed-lemon-special": {
  "file": "feed-lemon-special-v14.webp",
  "cup": [
   100.4153,
   92.7881,
   38.2034,
   12.4576
  ],
  "legacy": [
   100,
   91,
   47,
   7.84
  ]
 },
 "feed-lavender-special": {
  "file": "feed-lavender-special-v14.webp",
  "cup": [
   99.4117,
   107.5039,
   49.8104,
   18.4338
  ],
  "legacy": [
   100,
   128,
   60,
   10.96
  ]
 },
 "feed-peach-special": {
  "file": "feed-peach-special-v14.webp",
  "cup": [
   100.0,
   77.3314,
   41.0203,
   13.5407
  ],
  "legacy": [
   100,
   79,
   45,
   7.4
  ]
 },
 "feed-cream-special": {
  "file": "feed-cream-special-v14.webp",
  "cup": [
   59.6817,
   108.2019,
   22.9834,
   7.0119
  ],
  "legacy": [
   100,
   94,
   51,
   9.14
  ]
 },
 "feed-aqua-special": {
  "file": "feed-aqua-special-v14.webp",
  "cup": [
   100.1751,
   81.2177,
   32.5647,
   8.7539
  ],
  "legacy": [
   100,
   67,
   28,
   3.28
  ]
 }
};
let count=0,guards=0;
for(const [id,m] of Object.entries({...targets,...grains}))for(const stage of ['juvenile','adult'])for(const color of ['sakura','white','silver','cinnamon'])for(const status of ['ready','failed']){
 const request={id,asset:m.file,version:Number(m.file.match(/-v(\d+)\./)[1]),status,stage,color};
 for(const bad of [{status:'unknown'},{status:'pending'},{pose:'left'},{version:9},{id:'__proto__'},{asset:'wrong.webp'},{stage:'egg'},{color:'unknown'}]){
  assert.equal(drinkAnchor({...request,...bad}),null);guards++;
 }
 const {left,bottom,dx,dy,flip,width,ledge:l}=drinkAnchor(request);
 const f=poseGeometry(color,stage,'peck'),v=f.window;
 const scene=(a,b)=>[left+width*(dx/100+.5+flip*(a-.5)),100-bottom+2.55*width/.85*(dy/100-1+b)];
 const silhouette=f.clip.map(([x,y])=>scene(v.left+v.width*x/100,v.top+v.height*y/100));
 const [x,y,rx]=(status==='ready'?m.cup:m.legacy)??[];
 const [cx,cy]=m.cup?[x-rx*.48,y]:status==='ready'?m.drinkContact:vector[id.split('-')[1]];
 const xx=54+41*cx/200,yy=100-2.55*41*(180-cy)/200;
 const [footX,footY]=scene(.54,.975);
 assert(silhouette.some(([x,y])=>Math.abs(x-xx)<1e-8&&Math.abs(y-yy)<1e-8));
 assert(silhouette.every(([x,y])=>x>=0&&y>=0&&x<=100&&y<=100));
 assert(footX<xx&&Math.abs(footY-l.top)<1e-8&&footX>0&&footX<l.width);
 assert(l.top+l.height<=100&&l.height>=3&&l.width<=100);
 count++;
}
assert.equal(count,512);assert.equal(guards,4096);console.log({count,guards});
